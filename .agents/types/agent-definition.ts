export interface AgentDefinition {
    id: string
    displayName: string
    model: string
    publisher?: string
    version?: string
    spawnerPrompt?: string
    spawnableAgents?: string[]
    toolNames?: string[]
    systemPrompt?: string
    instructionsPrompt?: string
    stepPrompt?: string
    includeMessageHistory?: boolean
    outputMode?: 'last_message' | 'all_messages' | 'structured_output'
    inputSchema?: Record<string, unknown>
    [key: string]: unknown
}
