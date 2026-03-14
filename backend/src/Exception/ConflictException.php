<?php

namespace App\Exception;

class ConflictException extends \RuntimeException
{
    public function __construct(string $message = 'Resource conflict', int $code = 0, ?\Throwable $previous = null)
    {
        parent::__construct($message, $code, $previous);
    }
}
