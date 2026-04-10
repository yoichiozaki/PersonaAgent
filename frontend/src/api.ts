const API_BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`API Error ${res.status}: ${text}`)
  }
  return res.json()
}

// --- Users ---

export interface UserInfo {
  user_id: string
  display_name: string
  created_at: string
  episode_count: number
  persona_version: number
}

export const fetchUsers = () => request<UserInfo[]>('/users')

export const createUser = (user_id: string, display_name: string, initial_persona?: string) =>
  request<UserInfo>('/users', {
    method: 'POST',
    body: JSON.stringify({ user_id, display_name, initial_persona }),
  })

export const deleteUser = (user_id: string) =>
  request<{ status: string }>(`/users/${encodeURIComponent(user_id)}`, {
    method: 'DELETE',
  })

// --- Persona ---

export interface PersonaVersion {
  version: number
  prompt: string
  created_at: string
  alignment_loss: string | null
  alignment_gradient: string | null
}

export interface PersonaData {
  user_id: string
  current_version: number
  current_prompt: string
  versions: PersonaVersion[]
}

export const fetchPersona = (userId: string) =>
  request<PersonaData>(`/users/${encodeURIComponent(userId)}/persona`)

export interface AlignmentStep {
  iteration: number
  textual_loss: string
  gradient: string
  new_persona: string
}

export interface AlignmentResult {
  user_id: string
  initial_persona: string
  final_persona: string
  steps: AlignmentStep[]
}

export const runAlignment = (userId: string, batchSize?: number, iterations?: number) =>
  request<{ status: string }>(`/users/${encodeURIComponent(userId)}/align`, {
    method: 'POST',
    body: JSON.stringify({ batch_size: batchSize, iterations }),
  })

export interface AlignProgress {
  status: 'idle' | 'running' | 'completed' | 'failed'
  iteration: number
  total_iterations: number
  step: string
  result: AlignmentResult | null
  error: string | null
}

export const fetchAlignProgress = (userId: string) =>
  request<AlignProgress>(`/users/${encodeURIComponent(userId)}/align/progress`)

// --- Memory ---

export interface MemoryData {
  episodes: { id: string; timestamp: string; query: string; response: string }[]
  semantic_profile: string | null
}

export const fetchMemory = (userId: string, limit = 20) =>
  request<MemoryData>(`/users/${encodeURIComponent(userId)}/memory?limit=${limit}`)

// --- Chat ---

export interface ChatResponse {
  user_id: string
  message: string
  persona_version: number
  episodic_memories_used: number
}

export const sendChat = (userId: string, message: string) =>
  request<ChatResponse>('/chat', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, message }),
  })

export interface SimulatedPersona {
  key: string
  name: string
}

export const fetchSimulatedPersonas = () =>
  request<SimulatedPersona[]>('/chat/simulate-personas')

export const simulateUserMessage = (userId: string, personaKey: string, context?: string) =>
  request<{ generated_message: string }>('/chat/simulate-user', {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, persona_key: personaKey, context }),
  })

export interface ChatHistoryItem {
  role: string
  content: string
  timestamp: string
}

export const fetchChatHistory = (userId: string, limit = 50) =>
  request<ChatHistoryItem[]>(`/users/${encodeURIComponent(userId)}/chat-history?limit=${limit}`)

// --- Evaluation ---

export interface TaskInfo {
  name: string
  type: string
  description: string
}

export const fetchTasks = () => request<TaskInfo[]>('/evaluation/tasks')

export const downloadDataset = (taskName: string) =>
  request<{ status: string }>(`/evaluation/download/${taskName}`, { method: 'POST' })

export interface EvalRun {
  id: string
  task: string
  method: string
  status: string
  metrics: Record<string, number> | null
  sample_count: number
  completed_count: number
  current_step: string | null
  created_at: string
  completed_at: string | null
}

export const startEvalRun = (task: string, method: string, sampleSize?: number) =>
  request<{ status: string }>('/evaluation/run', {
    method: 'POST',
    body: JSON.stringify({ task, method, sample_size: sampleSize }),
  })

export const fetchEvalRuns = () => request<EvalRun[]>('/evaluation/runs')

export const clearEvalRuns = () =>
  request<{ status: string }>('/evaluation/runs', { method: 'DELETE' })

export const fetchComparison = (task?: string) =>
  request<EvalRun[]>(`/evaluation/compare${task ? `?task=${task}` : ''}`)

// --- Settings ---

export interface AppSettings {
  episodic_top_k: number
  semantic_rebuild_interval: number
  alignment_batch_size: number
  alignment_iterations: number
  eval_concurrency: number
  llm_provider: string
  azure_openai_deployment: string
  embedding_deployment: string
  simulate_system_prompt: string
  loss_system_prompt: string
  gradient_system_prompt: string
  rewrite_system_prompt: string
}

export const fetchSettings = () => request<AppSettings>('/settings')

export const updateSettings = (updates: Partial<AppSettings>) =>
  request<{ status: string }>('/settings', {
    method: 'PUT',
    body: JSON.stringify(updates),
  })
