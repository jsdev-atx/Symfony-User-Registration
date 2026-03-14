<?php

namespace App\Tests\Functional\Property;

use Doctrine\ORM\Tools\SchemaTool;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

/**
 * Base class for property-based functional tests.
 *
 * Provides a fresh database state before each test and common
 * helper methods for generating random test data.
 */
abstract class AbstractPropertyTestCase extends WebTestCase
{
    protected static array $roles = ['admin', 'manager', 'user'];
    protected static array $statuses = ['active', 'inactive', 'pending'];
    protected KernelBrowser $client;
    private static bool $schemaCreated = false;

    protected function setUp(): void
    {
        parent::setUp();

        $this->client = static::createClient();

        $em = $this->client->getContainer()->get('doctrine')->getManager();
        $connection = $em->getConnection();

        // Create schema once per test suite run, then truncate for each test
        if (!self::$schemaCreated) {
            $schemaTool = new SchemaTool($em);
            $metadata = $em->getMetadataFactory()->getAllMetadata();
            $schemaTool->dropSchema($metadata);
            $schemaTool->createSchema($metadata);
            self::$schemaCreated = true;
        } else {
            $connection->executeStatement('TRUNCATE TABLE users RESTART IDENTITY CASCADE');
        }
    }

    protected static function randomString(int $minLength, int $maxLength): string
    {
        $chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        $length = random_int($minLength, $maxLength);
        $result = '';
        for ($i = 0; $i < $length; $i++) {
            $result .= $chars[random_int(0, strlen($chars) - 1)];
        }
        return $result;
    }

    /**
     * Generates a random valid user data array with a unique email suffix.
     */
    protected static function randomUserData(string $emailSuffix = ''): array
    {
        return [
            'firstName' => self::randomString(3, 50),
            'lastName' => self::randomString(3, 50),
            'email' => self::randomString(5, 20) . $emailSuffix . '@example.com',
            'role' => self::$roles[array_rand(self::$roles)],
            'status' => self::$statuses[array_rand(self::$statuses)],
        ];
    }
}
