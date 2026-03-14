<?php

namespace App\Exception;

class ValidationException extends \RuntimeException
{
    /** @var array<string, string[]> */
    private array $errors;

    /**
     * @param array<string, string[]> $errors Field-level errors mapping field names to arrays of error messages
     */
    public function __construct(array $errors, string $message = 'Validation failed', int $code = 0, ?\Throwable $previous = null)
    {
        $this->errors = $errors;
        parent::__construct($message, $code, $previous);
    }

    /**
     * @return array<string, string[]>
     */
    public function getErrors(): array
    {
        return $this->errors;
    }
}
