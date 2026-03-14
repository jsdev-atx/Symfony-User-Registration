<?php

namespace App\Tests\Unit\EventListener;

use App\EventListener\ExceptionListener;
use App\Exception\ConflictException;
use App\Exception\NotFoundException;
use App\Exception\ValidationException;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\HttpKernelInterface;

class ExceptionListenerTest extends TestCase
{
    private ExceptionListener $listener;
    private HttpKernelInterface $kernel;

    protected function setUp(): void
    {
        $this->listener = new ExceptionListener();
        $this->kernel = $this->createMock(HttpKernelInterface::class);
    }

    private function createEvent(\Throwable $exception): ExceptionEvent
    {
        return new ExceptionEvent(
            $this->kernel,
            new Request(),
            HttpKernelInterface::MAIN_REQUEST,
            $exception
        );
    }

    public function testValidationExceptionReturns422WithErrors(): void
    {
        $errors = [
            'email' => ['Email format is invalid'],
            'firstName' => ['First name is required'],
        ];
        $exception = new ValidationException($errors);
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $this->assertNotNull($response);
        $this->assertSame(422, $response->getStatusCode());

        $body = json_decode($response->getContent(), true);
        $this->assertSame('Validation failed', $body['message']);
        $this->assertSame($errors, $body['errors']);
    }

    public function testNotFoundExceptionReturns404(): void
    {
        $exception = new NotFoundException('User not found');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $this->assertNotNull($response);
        $this->assertSame(404, $response->getStatusCode());

        $body = json_decode($response->getContent(), true);
        $this->assertSame('User not found', $body['message']);
        $this->assertArrayNotHasKey('errors', $body);
    }

    public function testConflictExceptionReturns409(): void
    {
        $exception = new ConflictException('Email already exists');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $this->assertNotNull($response);
        $this->assertSame(409, $response->getStatusCode());

        $body = json_decode($response->getContent(), true);
        $this->assertSame('Email already exists', $body['message']);
        $this->assertArrayNotHasKey('errors', $body);
    }

    public function testUnhandledExceptionReturns500WithGenericMessage(): void
    {
        $exception = new \RuntimeException('Some internal error with sensitive details');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $this->assertNotNull($response);
        $this->assertSame(500, $response->getStatusCode());

        $body = json_decode($response->getContent(), true);
        $this->assertSame('Internal server error', $body['message']);
        $this->assertArrayNotHasKey('errors', $body);
    }

    public function testUnhandledExceptionDoesNotExposeInternalDetails(): void
    {
        $exception = new \RuntimeException('Database connection failed at host 192.168.1.1');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $content = $response->getContent();

        $this->assertStringNotContainsString('Database connection failed', $content);
        $this->assertStringNotContainsString('192.168.1.1', $content);
        $this->assertStringNotContainsString('trace', strtolower($content));
    }

    public function testValidationExceptionWithCustomMessage(): void
    {
        $errors = ['status' => ['Invalid status value']];
        $exception = new ValidationException($errors, 'Validation failed');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $body = json_decode($response->getContent(), true);

        $this->assertSame(422, $response->getStatusCode());
        $this->assertSame('Validation failed', $body['message']);
        $this->assertSame($errors, $body['errors']);
    }

    public function testResponseContentTypeIsJson(): void
    {
        $exception = new NotFoundException('User not found');
        $event = $this->createEvent($exception);

        ($this->listener)($event);

        $response = $event->getResponse();
        $this->assertSame('application/json', $response->headers->get('Content-Type'));
    }
}
