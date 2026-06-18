import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/app/Layout'
import { Button, Card, Field, Input } from '@/components/ui'
import { ChevronLeftIcon } from '@/components/Icon'
import { IconButton } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/app/auth'
import type { Units } from '@/lib/types'
import { useProfile, useUpdateProfile } from './api'

export function SettingsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: profile } = useProfile()
  const update = useUpdateProfile()

  const [name, setName] = useState('')
  const [units, setUnits] = useState<Units>('kg')
  const [saved, setSaved] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  // Hydrate the form once from the loaded profile (render-phase, not an effect).
  if (profile && !hydrated) {
    setName(profile.display_name ?? '')
    setUnits(profile.units)
    setHydrated(true)
  }

  async function save() {
    await update.mutateAsync({ display_name: name.trim(), units })
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        <IconButton onClick={() => navigate('/')} aria-label="Back">
          <ChevronLeftIcon size={22} />
        </IconButton>
        <PageHeader title="Settings" />
      </header>

      <div className="space-y-4">
        <Card className="space-y-4">
          <Field label="Display name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>

          <Field label="Weight unit" hint="display only; data is stored in kg">
            <div className="grid grid-cols-2 rounded-xl border border-slate-700 p-1 text-sm">
              {(['kg', 'lb'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => setUnits(u)}
                  className={
                    'rounded-lg py-2 font-medium transition-colors ' +
                    (units === u
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-slate-200')
                  }
                >
                  {u.toUpperCase()}
                </button>
              ))}
            </div>
          </Field>

          <Button onClick={save} disabled={update.isPending} className="w-full">
            {update.isPending ? 'Saving…' : saved ? 'Saved ✓' : 'Save changes'}
          </Button>
        </Card>

        <Card className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="text-sm text-slate-400">Signed in as</div>
            <div className="truncate text-slate-100">{user?.email}</div>
          </div>
          <Button variant="secondary" onClick={() => supabase.auth.signOut()}>
            Sign out
          </Button>
        </Card>

        <p className="text-center text-xs text-slate-600">Gym Simple · v1</p>
      </div>
    </>
  )
}
