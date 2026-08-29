<?php

// Polyfill for mbstring's mb_split when mbstring extension is not available.
// This is a lightweight fallback for local development only. Please enable
// the PHP `mbstring` extension in your environment for production.
if (!function_exists('mb_split')) {
    function mb_split($pattern, $string)
    {
        // Try to use the pattern as-is with unicode flag, otherwise wrap it.
        $p = $pattern;
        $ok = @preg_match($p, '') !== false;
        if (!$ok) {
            // Add delimiters and unicode modifier
            $p = '/' . str_replace('/', '\/', $pattern) . '/u';
        } else {
            if (substr($p, -1) !== 'u') {
                $p = $p . 'u';
            }
        }
        return preg_split($p, $string);
    }
}

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(\Illuminate\Http\Middleware\HandleCors::class);
        $middleware->validateCsrfTokens(except: [
            'api/*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
