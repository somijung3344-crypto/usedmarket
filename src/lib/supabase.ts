import { createClient } from "@supabase/supabase-js";

// 공개용(publishable) 키라 브라우저 코드에 있어도 안전합니다. 접근 제한은 DB의 RLS 정책이 담당합니다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://nxnfowavpjxdurhnltey.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_9RjC046wLLSeQTi1kLxFFA_p3wNUSfn";

export const supabase = createClient(url, key);
