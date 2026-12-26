import type { Caller } from '../brain/types.ts'
import { BANKER } from './banker.ts'
import { FRIEND } from './friend.ts'
import { OFFICER } from './officer.ts'

export const CALLERS: Caller[] = [BANKER, OFFICER, FRIEND]
