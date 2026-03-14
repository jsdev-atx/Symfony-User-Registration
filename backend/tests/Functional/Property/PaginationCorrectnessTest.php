<?php

namespace App\Tests\Functional\Property;

use Symfony\Component\HttpFoundation\Response;

/**
 * Tests that pagination metadata and data slicing are correct.
 *
 * For any set of N users and any valid page/limit combination,
 * GET /api/users should return at most `limit` users, `meta.total` should
 * equal N, `meta.totalPages` should equal ceil(N/limit), `meta.page` should
 * equal the requested page, and the returned data should correspond to the
 * correct offset slice of the full dataset.
 */
class PaginationCorrectnessTest extends AbstractPropertyTestCase
{
    public static function paginationDataProvider(): \Generator
    {
        for ($i = 0; $i < 20; $i++) {
            $n = random_int(1, 30);
            $limit = random_int(1, 15);
            $totalPages = (int) ceil($n / $limit);
            $page = random_int(1, $totalPages + 1);
            yield "iteration-$i (N=$n, page=$page, limit=$limit)" => [$n, $page, $limit];
        }
    }

    /**
     * @dataProvider paginationDataProvider
     */
    public function testPaginationCorrectness(int $n, int $page, int $limit): void
    {
        $createdIds = [];
        for ($i = 0; $i < $n; $i++) {
            $this->client->request(
                'POST', '/api/users', [], [],
                ['CONTENT_TYPE' => 'application/json'],
                json_encode(self::randomUserData('_' . $i . '_' . uniqid()))
            );
            $this->assertSame(Response::HTTP_CREATED, $this->client->getResponse()->getStatusCode());
            $body = json_decode($this->client->getResponse()->getContent(), true);
            $createdIds[] = $body['data']['id'];
        }

        $this->client->request('GET', "/api/users?page=$page&limit=$limit");
        $response = $this->client->getResponse();
        $this->assertSame(Response::HTTP_OK, $response->getStatusCode());

        $body = json_decode($response->getContent(), true);
        $this->assertArrayHasKey('data', $body);
        $this->assertArrayHasKey('meta', $body);

        $data = $body['data'];
        $meta = $body['meta'];

        $expectedTotalPages = (int) ceil($n / $limit);
        $this->assertSame($n, $meta['total']);
        $this->assertSame($expectedTotalPages, $meta['totalPages']);
        $this->assertSame($page, $meta['page']);
        $this->assertLessThanOrEqual($limit, count($data));

        $offset = ($page - 1) * $limit;
        $expectedSlice = array_slice($createdIds, $offset, $limit);
        $returnedIds = array_map(fn(array $user) => $user['id'], $data);
        $this->assertSame($expectedSlice, $returnedIds);
        $this->assertCount(count($expectedSlice), $data);
    }
}
