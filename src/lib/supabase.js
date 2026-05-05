import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://mangrxgusewzgtewoayx.supabase.co'

// Key for Groups 1 & 4 (Old key)
const KEY_1 = 'sb_publishable_Lm8aHNaxQgAsPwd0DH43Fw_dS9aoC5c'
// Key for Groups 2 & 3 (New key)
const KEY_2 = 'sb_publishable_W6vQ8EOl-PRlMDUY7IHQDQ_V3GnLGh2'

export const supabase1 = createClient(SUPABASE_URL, KEY_1)
export const supabase2 = createClient(SUPABASE_URL, KEY_2)
