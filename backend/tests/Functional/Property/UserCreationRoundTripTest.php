<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that creating a user and retrieving it returns consistent data.
 *
 * For any valid user data, creating via POST /api/users and fetching via
 * GET /api/users/{id} should return an object with all the same field values
 * that were submitted, plus a valid id, createdAt, and updatedAt.
 */
class UserCreationRoundTripTest extends AbstractPropertyTestCase
{
    public static function randomValidUserDataProvider(): \Generator
    {
        for ($i = 0; $i < 20; $i++) {
            yield "iteration-$i" => [self::randomUserData('_' . $i)];
        }
    }

    /**
     * @dataProvider randomValidUserDataProvider
     */
    public function testUserCreationAndRetrievalRoundTrip(array $userData): void
    {
        // Create
        $this->client->request(
            'POST',
            '/api/users',
            [],
            [],
            ['CONTENT_TYPE' => 'application/json'],
            json_encode($userData)
        );

        $createResponse = $this->client->getResponse();
        $this->assertSame(Response::HTTP_CREATED, $createResponse->getStatusCode());

        $createBody = json_decode($createResponse->getContent(), true);
        $this->assertArrayHasKey('data', $createBody);
        $createdUser = $createBody['data'];

        $this->assertIsInt($createdUser['id']);
        $this->assertGreaterThan(0, $createdUser['id']);
        $this->assertNotEmpty($createdUser['createdAt']);
        $this->assertNotEmpty($createdUser['updatedAt']);

        foreach (['firstName', 'lastName', 'email', 'role', 'status'] as $field) {
            $this->assertSame($userData[$field], $createdUser[$field], "$field must match");
        }

        // Retrieve
        $this->client->request('GET', "/api/users/{$createdUser['id']}");
        $getResponse = $this->client->getResponse();
        $this->assertSame(Response::HTTP_OK, $getResponse->getStatusCode());

        $getBody = json_decode($getResponse->getContent(), true);
        $this->assertArrayHasKey('data', $getBody);
        $retrievedUser = $getBody['data'];

        foreach (['firstName', 'lastName', 'email', 'role', 'status'] as $field) {
            $this->assertSame($userData[$field], $retrievedUser[$field], "Retrieved $field must match");
        }

        $this->assertSame($createdUser['id'], $retrievedUser['id']);
        $this->assertSame($createdUser['createdAt'], $retrievedUser['createdAt']);
        $this->assertSame($createdUser['updatedAt'], $retrievedUser['updatedAt']);

        // Verify all expected fields are present
        $expectedFields = ['id', 'firstName', 'lastName', 'email', 'role', 'status', 'createdAt', 'updatedAt'];
        foreach ($expectedFields as $field) {
            $this->assertArrayHasKey($field, $retrievedUser, "Must contain field: $field");
        }
    }
}
