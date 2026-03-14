<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that deleting a user actually removes it from the database.
 *
 * For any existing user, sending DELETE /api/users/{id} should return 204,
 * and a subsequent GET /api/users/{id} should return 404.
 */
class DeleteRemovesUserTest extends AbstractPropertyTestCase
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
    public function testDeleteRemovesUser(array $userData): void
    {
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
        $userId = $createBody['data']['id'];
        $this->assertIsInt($userId);

        $this->client->request('DELETE', "/api/users/{$userId}");
        $this->assertSame(Response::HTTP_NO_CONTENT, $this->client->getResponse()->getStatusCode());

        $this->client->request('GET', "/api/users/{$userId}");
        $getResponse = $this->client->getResponse();
        $this->assertSame(Response::HTTP_NOT_FOUND, $getResponse->getStatusCode());

        $getBody = json_decode($getResponse->getContent(), true);
        $this->assertArrayHasKey('message', $getBody);
        $this->assertNotEmpty($getBody['message']);
    }
}
