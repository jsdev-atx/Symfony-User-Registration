<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that duplicate email addresses are properly rejected.
 *
 * For any two sets of valid user data sharing the same email address,
 * creating the first user should succeed with 201, and creating the second
 * should fail with 409. Similarly, updating an existing user's email to
 * match another existing user's email should fail with 409.
 */
class EmailUniquenessTest extends AbstractPropertyTestCase
{
    public static function duplicateEmailDataProvider(): \Generator
    {
        for ($i = 0; $i < 20; $i++) {
            $sharedEmail = self::randomString(5, 20) . '_' . $i . '@example.com';
            $userA = self::randomUserData('');
            $userA['email'] = $sharedEmail;
            $userB = self::randomUserData('');
            $userB['email'] = $sharedEmail;
            yield "iteration-$i" => [$userA, $userB];
        }
    }

    public static function updateEmailConflictDataProvider(): \Generator
    {
        for ($i = 0; $i < 20; $i++) {
            yield "iteration-$i" => [
                self::randomUserData('_a' . $i),
                self::randomUserData('_b' . $i),
            ];
        }
    }

    /**
     * @dataProvider duplicateEmailDataProvider
     */
    public function testDuplicateEmailOnCreateReturns409(array $userA, array $userB): void
    {
        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($userA));
        $this->assertSame(Response::HTTP_CREATED, $this->client->getResponse()->getStatusCode());

        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($userB));
        $responseB = $this->client->getResponse();
        $this->assertSame(Response::HTTP_CONFLICT, $responseB->getStatusCode());

        $body = json_decode($responseB->getContent(), true);
        $this->assertArrayHasKey('message', $body);
        $this->assertNotEmpty($body['message']);
    }

    /**
     * @dataProvider updateEmailConflictDataProvider
     */
    public function testUpdateEmailToDuplicateReturns409(array $userA, array $userB): void
    {
        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($userA));
        $this->assertSame(Response::HTTP_CREATED, $this->client->getResponse()->getStatusCode());

        $this->client->request('POST', '/api/users', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($userB));
        $responseB = $this->client->getResponse();
        $this->assertSame(Response::HTTP_CREATED, $responseB->getStatusCode());

        $bodyB = json_decode($responseB->getContent(), true);
        $userBId = $bodyB['data']['id'];

        $updateData = $userB;
        $updateData['email'] = $userA['email'];

        $this->client->request('PUT', "/api/users/{$userBId}", [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($updateData));
        $updateResponse = $this->client->getResponse();
        $this->assertSame(Response::HTTP_CONFLICT, $updateResponse->getStatusCode());

        $body = json_decode($updateResponse->getContent(), true);
        $this->assertArrayHasKey('message', $body);
        $this->assertNotEmpty($body['message']);
    }
}
