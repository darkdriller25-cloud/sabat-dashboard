<?php

namespace Illuminate\Support {
    if (!function_exists('mb_split')) {
        function mb_split($pattern, $string)
        {
            $p = $pattern;
            $ok = @preg_match($p, '') !== false;
            if (!$ok) {
                $p = '/' . str_replace('/', '\\/', $pattern) . '/u';
            } else {
                if (substr($p, -1) !== 'u') {
                    $p = $p . 'u';
                }
            }
            return \preg_split($p, $string);
        }
    }
}

namespace {
    use Illuminate\Foundation\Application;
    use Illuminate\Http\Request;

    define('LARAVEL_START', microtime(true));

    // Ensure mb_split is available early during bootstrap (local dev fallback).
    if (!function_exists('mb_split')) {
        function mb_split($pattern, $string)
        {
            $p = $pattern;
            $ok = @preg_match($p, '') !== false;
            if (!$ok) {
                $p = '/' . str_replace('/', '\/', $pattern) . '/u';
            } else {
                if (substr($p, -1) !== 'u') {
                    $p = $p . 'u';
                }
            }
            return preg_split($p, $string);
        }
    }

    // Determine if the application is in maintenance mode...
    if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
        require $maintenance;
    }

    // Register the Composer autoloader...
    require __DIR__.'/../vendor/autoload.php';

    // Bootstrap Laravel and handle the request...
    /** @var Application $app */
    $app = require_once __DIR__.'/../bootstrap/app.php';

    $app->handleRequest(Request::capture());
}
