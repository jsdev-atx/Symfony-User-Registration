<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that non-existent user IDs return 404 across all endpoints.
 *
 * For any ID that does not exist in the database, GET /api/users/{id},
 * PUT /api/users/{id}, and DELETE /api/users/{id} should all return a 404
 * status code with a JSON body containing a `message` field.
 */
class NonExistentIdTest extends AbstractPropertyTestCase
{
    public static function nonExistentIdDataProvider(): \Generator
    {
        for ($i = 0; $i < 20; $i++) {
            yield "iteration-$i" => [random_int(10000, 999999)];
        }
    }

    /**
     * @dataProvider nonExistentIdDataProvider
     */
    public function testGetNonExistentUserReturns404(int $id): void
    {
        $this->client->request('GET', "/api/users/{$id}");
        $this->assert404WithMessage($this->client->getResponse());
    }

    /**
     * @dataProvider nonExistentIdDataProvider
     */
    public function testPutNonExistentUserReturns404(int $id): void
    {
        $this->client->request(
            'PUT',
            "/api/users/{$id}",
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode([
                'firstName' => 'Jane',
                'lastName' => 'Doe',
                'email' => "jane.doe.{$id}@example.com",
                'role' => 'admin',
                'status' => 'active',
            ])
        );
        $this->assert404WithMessage($this->client->getResponse());
    }

    /**
     * @dataProvider nonExistentIdDataProvider
     */
    public function testDeleteNonExistentUserReturns404(int $id): void
    {
        $this->client->request('DELETE', "/api/users/{$id}");
        $this->assert404WithMessage($this->client->getResponse());
    }

    private function assert404WithMessage(\Symfony\Component\HttpFoundation\Response $response): void
    {
        $this->assertSame(Response::HTTP_NOT_FOUND, $response->getStatusCode());
        $body = json_decode($response->getContent(), true);
        $this->assertIsArray($body);
        $this->assertArrayHasKey('message', $body);
        $this->assertNotEmpty($body['message']);
    }
}
