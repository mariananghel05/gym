import { Card } from '@/components/ui'

/** Shown when VITE_SUPABASE_* env vars are missing, so the app never crashes. */
export function SetupNotice() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <img src="/logo.svg" alt="" className="mx-auto mb-4 h-16 w-16" />
      <h1 className="mb-2 text-center text-2xl font-bold text-slate-50">
        Almost there
      </h1>
      <p className="mb-6 text-center text-sm text-slate-400">
        Gym Simple needs a Supabase project for accounts and cloud sync.
      </p>
      <Card className="space-y-3 text-sm text-slate-300">
        <p className="font-semibold text-slate-100">Quick setup</p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Create a free project at{' '}
            <span className="text-indigo-300">supabase.com</span>.
          </li>
          <li>
            Run <span className="text-indigo-300">supabase/migrations/0001_init.sql</span>{' '}
            in the SQL editor.
          </li>
          <li>
            Copy <code className="rounded bg-slate-800 px-1">.env.example</code> to{' '}
            <code className="rounded bg-slate-800 px-1">.env</code> and fill in your
            project URL and anon key.
          </li>
          <li>Restart the dev server.</li>
        </ol>
      </Card>
    </div>
  )
}
