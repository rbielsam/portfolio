<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('profile', function (Blueprint $table) {
            $table->string('snow_style', 20)->default('off');
        });

        DB::table('profile')
            ->where('snow_enabled', true)
            ->update(['snow_style' => 'classic']);

        Schema::table('profile', function (Blueprint $table) {
            $table->dropColumn('snow_enabled');
        });
    }

    public function down(): void
    {
        Schema::table('profile', function (Blueprint $table) {
            $table->boolean('snow_enabled')->default(false);
        });

        DB::table('profile')
            ->where('snow_style', '!=', 'off')
            ->update(['snow_enabled' => true]);

        Schema::table('profile', function (Blueprint $table) {
            $table->dropColumn('snow_style');
        });
    }
};
