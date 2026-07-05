import { getSupabaseBrowserClient } from './supabase/client'

export type SavedAddress = {
  id: string
  label: string
  name: string
  line1: string
  line2: string
  city: string
  state: string
  postalCode: string
  country: string
  lastUsedAt: string
}

export type AddressInput = Omit<SavedAddress, 'id' | 'lastUsedAt'>

type AddressRow = {
  id: string
  label: string | null
  name: string | null
  line1: string | null
  line2: string | null
  city: string | null
  state: string | null
  postal_code: string | null
  country: string | null
  last_used_at: string | null
}

function toAddress(r: AddressRow): SavedAddress {
  return {
    id: r.id,
    label: r.label ?? '',
    name: r.name ?? '',
    line1: r.line1 ?? '',
    line2: r.line2 ?? '',
    city: r.city ?? '',
    state: r.state ?? '',
    postalCode: r.postal_code ?? '',
    country: r.country ?? '',
    lastUsedAt: r.last_used_at ?? '',
  }
}

const COLUMNS = 'id, label, name, line1, line2, city, state, postal_code, country, last_used_at'

function toRow(input: AddressInput) {
  return {
    label: input.label,
    name: input.name,
    line1: input.line1,
    line2: input.line2,
    city: input.city,
    state: input.state,
    postal_code: input.postalCode,
    country: input.country,
  }
}

// Sorted by most-recently-used so the checkout selector can pre-pick the default
// entry. RLS scopes results to the owner; [] for guests / on error.
export async function listMyAddresses(): Promise<SavedAddress[]> {
  try {
    const supabase = getSupabaseBrowserClient()
    const { data, error } = await supabase
      .from('addresses')
      .select(COLUMNS)
      .order('last_used_at', { ascending: false, nullsFirst: false })
      .order('updated_at', { ascending: false })
    if (error) throw error
    return (data as AddressRow[]).map(toAddress)
  } catch {
    return []
  }
}

export async function createMyAddress(input: AddressInput): Promise<SavedAddress> {
  const supabase = getSupabaseBrowserClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Not signed in')
  const { data, error } = await supabase
    .from('addresses')
    .insert({ user_id: user.id, ...toRow(input), last_used_at: new Date().toISOString() })
    .select(COLUMNS)
    .single<AddressRow>()
  if (error) throw error
  return toAddress(data)
}

export async function updateMyAddress(id: string, input: AddressInput): Promise<SavedAddress> {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase
    .from('addresses')
    .update(toRow(input))
    .eq('id', id)
    .select(COLUMNS)
    .single<AddressRow>()
  if (error) throw error
  return toAddress(data)
}

export async function deleteMyAddress(id: string): Promise<void> {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from('addresses').delete().eq('id', id)
  if (error) throw error
}

// Bumps last_used_at so the next checkout pre-selects this entry. Fire-and-forget.
export async function touchAddress(id: string): Promise<void> {
  try {
    const supabase = getSupabaseBrowserClient()
    await supabase.from('addresses').update({ last_used_at: new Date().toISOString() }).eq('id', id)
  } catch {
    // ignore
  }
}
