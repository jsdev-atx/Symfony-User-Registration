<?php

namespace App\Enum;

enum Role: string
{
    case Admin = 'admin';
    case Manager = 'manager';
    case User = 'user';
}
