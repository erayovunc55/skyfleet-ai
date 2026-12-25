<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class DriverAccountDeletionRequests extends Command
{
    protected $signature = 'skyfleet:driver-account-deletion {action=list : list, inspect, or complete} {reference?}
        {--personal-data-erased : Operator verified all non-required personal data and linked individual accounts were erased}
        {--confirmation-sent : Operator delivered completion confirmation to the verified requester}';

    protected $description = 'Inspect and close verified manual account-deletion cases; does not delete accounts';

    public function handle(): int
    {
        $action = $this->argument('action');
        $table = 'driver_account_deletion_requests';

        if ($action === 'list') {
            $this->table(['Reference', 'Source', 'Requested', 'Due'], DB::table($table)
                ->where('status', 'pending')->orderBy('due_at')
                ->get(['reference', 'source', 'created_at', 'due_at'])
                ->map(fn ($row) => (array) $row)->all());
            return self::SUCCESS;
        }

        if (!in_array($action, ['inspect', 'complete'], true) || !$this->argument('reference')) {
            $this->error('Specify inspect or complete and the exact request reference.');
            return self::FAILURE;
        }

        $case = DB::table($table)->where('reference', $this->argument('reference'))->first();
        if (!$case || $case->status !== 'pending' || !$case->user_id) {
            $this->error('No pending request with that reference.');
            return self::FAILURE;
        }

        if ($action === 'inspect') {
            $this->line('User ID: '.$case->user_id.' | Supplier ID at request: '.($case->supplier_id ?? 'none'));
            $this->line('Source: '.$case->source.' | Due: '.$case->due_at);
            $user = DB::table('users')->where('id', $case->user_id)->first(['id', 'supplier_id', 'role', 'is_active']);
            if ($user) {
                $this->line('Current account: '.json_encode($user, JSON_THROW_ON_ERROR));
                if ($user->supplier_id) {
                    $this->line('Linked supplier user count: '.DB::table('users')->where('supplier_id', $user->supplier_id)->count());
                }
            }
            // Read-only inventory of direct references in the current database, including
            // tables added after this release. Extra application/file/JSON references
            // require the manual data inventory in the rollout runbook.
            foreach (Schema::getTables() as $metadata) {
                $name = $metadata['name'];
                if ($name === $table) continue;
                $columns = Schema::getColumnListing($name);
                foreach (array_intersect($columns, ['user_id', 'driver_id', 'uploaded_by', 'created_by', 'updated_by', 'actor_id']) as $column) {
                    $count = DB::table($name)->where($column, $case->user_id)->count();
                    if ($count > 0) $this->line("$name.$column: $count");
                }
            }

            return self::SUCCESS;
        }

        if (!$this->option('personal-data-erased') || !$this->option('confirmation-sent')) {
            $this->error('Do not close until the full erasure checklist and confirmation are complete.');
            return self::FAILURE;
        }

        return DB::transaction(function () use ($table, $case) {
            $locked = DB::table($table)->where('reference', $case->reference)->lockForUpdate()->first();
            if (!$locked || $locked->status !== 'pending'
                || DB::table('users')->where('id', $locked->user_id)->exists()) {
                $this->error('The account still exists, or the request is no longer pending. Deactivation is not deletion.');
                return self::FAILURE;
            }
            DB::table($table)->where('reference', $case->reference)->update([
                'user_id' => null,
                'supplier_id' => null,
                'status' => 'completed',
                'completed_at' => now(),
                'updated_at' => now(),
            ]);
            $this->info('Deletion confirmation recorded. Identifying links removed.');
            return self::SUCCESS;
        }, 3);
    }
}
