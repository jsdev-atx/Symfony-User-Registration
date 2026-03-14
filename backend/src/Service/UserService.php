<?php

namespace App\Service;

use App\Entity\User;
use App\Enum\Role;
use App\Enum\Status;
use App\Exception\ConflictException;
use App\Exception\NotFoundException;
use App\Exception\ValidationException;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;

class UserService
{
    public function __construct(
        private UserRepository $userRepository,
        private EntityManagerInterface $entityManager,
    ) {
    }

    /**
     * @return array{data: array, meta: array{total: int, page: int, limit: int, totalPages: int}}
     */
    public function listUsers(int $page, int $limit): array
    {
        $users = $this->userRepository->findPaginated($page, $limit);
        $total = $this->userRepository->countAll();

        return [
            'data' => array_map(fn(User $u) => $u->toArray(), $users),
            'meta' => [
                'total' => $total,
                'page' => $page,
                'limit' => $limit,
                'totalPages' => (int) ceil($total / $limit),
            ],
        ];
    }

    public function getUser(int $id): User
    {
        $user = $this->userRepository->find($id);

        if (!$user) {
            throw new NotFoundException('User not found');
        }

        return $user;
    }

    public function createUser(array $data): User
    {
        $errors = $this->validateUserData($data);

        if (!empty($errors)) {
            throw new ValidationException($errors);
        }

        // Check email uniqueness
        $existingUser = $this->userRepository->findByEmail($data['email']);
        if ($existingUser) {
            throw new ConflictException('Email already exists');
        }

        $user = new User();
        $user->setFirstName($data['firstName']);
        $user->setLastName($data['lastName']);
        $user->setEmail($data['email']);
        $user->setRole(Role::from($data['role']));
        $user->setStatus(Status::from($data['status']));

        $this->entityManager->persist($user);
        $this->entityManager->flush();

        return $user;
    }

    public function updateUser(int $id, array $data): User
    {
        $user = $this->userRepository->find($id);

        if (!$user) {
            throw new NotFoundException('User not found');
        }

        $errors = $this->validateUserData($data);

        if (!empty($errors)) {
            throw new ValidationException($errors);
        }

        // Check email uniqueness (skip if email unchanged)
        if ($data['email'] !== $user->getEmail()) {
            $existingUser = $this->userRepository->findByEmail($data['email']);
            if ($existingUser) {
                throw new ConflictException('Email already exists');
            }
        }

        $user->setFirstName($data['firstName']);
        $user->setLastName($data['lastName']);
        $user->setEmail($data['email']);
        $user->setRole(Role::from($data['role']));
        $user->setStatus(Status::from($data['status']));

        $this->entityManager->flush();

        return $user;
    }

    public function deleteUser(int $id): void
    {
        $user = $this->userRepository->find($id);

        if (!$user) {
            throw new NotFoundException('User not found');
        }

        $this->entityManager->remove($user);
        $this->entityManager->flush();
    }

    /**
     * Validates user data and collects all field-level errors at once.
     *
     * @return array<string, string[]> Field-level errors
     */
    private function validateUserData(array $data): array
    {
        $errors = [];

        // firstName: required, non-empty string
        if (!isset($data['firstName']) || !is_string($data['firstName']) || trim($data['firstName']) === '') {
            $errors['firstName'] = ['First name is required'];
        }

        // lastName: required, non-empty string
        if (!isset($data['lastName']) || !is_string($data['lastName']) || trim($data['lastName']) === '') {
            $errors['lastName'] = ['Last name is required'];
        }

        // email: required, non-empty, valid format
        if (!isset($data['email']) || !is_string($data['email']) || trim($data['email']) === '') {
            $errors['email'] = ['Email is required'];
        } elseif (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = ['Email format is invalid'];
        }

        // role: required, must be valid enum value
        if (!isset($data['role']) || !is_string($data['role']) || trim($data['role']) === '') {
            $errors['role'] = ['Role is required'];
        } elseif (!in_array($data['role'], array_map(fn(Role $r) => $r->value, Role::cases()), true)) {
            $errors['role'] = ['Role must be one of: admin, manager, user'];
        }

        // status: required, must be valid enum value
        if (!isset($data['status']) || !is_string($data['status']) || trim($data['status']) === '') {
            $errors['status'] = ['Status is required'];
        } elseif (!in_array($data['status'], array_map(fn(Status $s) => $s->value, Status::cases()), true)) {
            $errors['status'] = ['Status must be one of: active, inactive, pending'];
        }

        return $errors;
    }
}
