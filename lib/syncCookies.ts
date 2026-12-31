import { cookies } from "next/headers"

// Next 15 still lets server code read cookies synchronously (Next 16 does not). The login checks
// (isMember, owner, admin) are called synchronously in many places, so this keeps them as they are.
// TODO before moving to Next 16: make these checks async and await them everywhere.
type SyncCookies = { get(name: string): { value: string } | undefined }
export const syncCookies = () => cookies() as unknown as SyncCookies
