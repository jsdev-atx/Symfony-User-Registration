<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that invalid user data is rejected with structured error responses.
 *
 * For any user data that violates at least one validation rule, both
 * POST /api/users and PUT /api/users/{id} should return 422 with a JSON
 * body containing a `message` field and an `errors` object mapping field
 * names to arrays of error messages.
 */
class ValidationRejectsInvalidDataTest extends AbstractPropertyTestCase
{
    private static array $validRoles = ['admin', 'manager', 'user'];
    private static array $validStatuses = ['active', 'inactive', 'pending'];

    public static function invalidUserDataProvider(): \Generator
    {
        $fields = ['firstName', 'lastName', 'email', 'role', 'status'];

        for ($i = 0; $i < 20; $i++) {
            $data = [
                'firstName' => self::randomString(3, 30),
                'lastName' => self::randomString(3, 30),
                'email' => self::randomString(5, 15) . '_' . $i . '@example.com',
                'role' => self::$validRoles[array_rand(self::$validRoles)],
                'status' => self::$validStatuses[array_rand(self::$validStatuses)],
            ];

            $invalidatedFields = [];
            foreach ($fields as $field) {
                if (random_int(0, 1) === 1) {
                    $invalidatedFields[] = $field;
                }
            }
            if (empty($invalidatedFields)) {
                $invalidatedFields[] = $fields[array_rand($fields)];
            }

            foreach ($invalidatedFields as $field) {
                $data[$field] = self::invalidateField($field, $i);
            }

            yield "iteration-$i" => [$data, $invalidatedFields];
        }
    }

    /**
     * @dataProvider invalidUserDataProvider
     */
    public function testPostWithInvalidDataReturns422(array $data, array $expectedErrorFields): void
    {
        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($data));
        $this->assert422WithFieldErrors($this->client->getResponse(), $expectedErrorFields);
    }

    /**
     * @dataProvider invalidUserDataProvider
     */
    public function testPutWithInvalidDataReturns422(array $data, array $expectedErrorFields): void
    {
        // Create a valid user first
        $validUser = self::randomUserData('_valid_' . random_int(100000, 999999));
        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($validUser));
        $this->assertSame(Response::HTTP_CREATED, $this->client->getResponse()->getStatusCode());

        $createdBody = json_decode($this->client->getResponse()->getContent(), true);
        $userId = $createdBody['data']['id'];

        $this->client->request('PUT', "/api/users/{$userId}", [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($data));
        $this->assert422WithFieldErrors($this->client->getResponse(), $expectedErrorFields);
    }

    private function assert422WithFieldErrors(Response $response, array $expectedErrorFields): void
    {
        $this->assertSame(Response::HTTP_UNPROCESSABLE_ENTITY, $response->getStatusCode());
        $body = json_decode($response->getContent(), true);
        $this->assertIsArray($body);
        $this->assertArrayHasKey('message', $body);
        $this->assertNotEmpty($body['message']);
        $this->assertArrayHasKey('errors', $body);
        $this->assertIsArray($body['errors']);

        foreach ($expectedErrorFields as $field) {
            $this->assertArrayHasKey($field, $body['errors'], "Field '$field' should appear in errors");
            $this->assertIsArray($body['errors'][$field]);
            $this->assertNotEmpty($body['errors'][$field]);
        }
    }

    private static function invalidateField(string $field, int $seed): string|int|null
    {
        return match ($field) {
            'firstName', 'lastName' => self::randomEmptyOrWhitespace(),
            'email' => self::randomInvalidEmail($seed),
            'role' => self::randomInvalidEnum($seed),
            'status' => self::randomInvalidEnum($seed),
            default => '',
        };
    }

    private static function randomEmptyOrWhitespace(): string
    {
        $options = ['', ' ', '  ', '   ', "\t", "\n"];
        return $options[array_rand($options)];
    }

    private static function randomInvalidEmail(int $seed): string
    {
        $invalidEmails = [
            '', ' ', 'notanemail', 'missing@', '@nodomain.com',
            'spaces in@email.com', 'double@@at.com', self::randomString(3, 10),
        ];
        return $invalidEmails[$seed % count($invalidEmails)];
    }

    private static function randomInvalidEnum(int $seed): string
    {
        $invalidValues = [
            '', ' ', 'invalid', 'ADMIN', 'superadmin',
            'unknown', '123', self::randomString(5, 15),
        ];
        return $invalidValues[$seed % count($invalidValues)];
    }
}
