package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ChatDao {
    @Query("SELECT * FROM chat_threads ORDER BY pinned DESC, updatedAt DESC")
    fun observeThreads(): Flow<List<ChatThreadEntity>>

    @Query("SELECT * FROM chat_threads ORDER BY pinned DESC, updatedAt DESC")
    suspend fun getThreadsOnce(): List<ChatThreadEntity>

    @Query("SELECT * FROM chat_threads WHERE chatId = :chatId LIMIT 1")
    suspend fun getThread(chatId: Long): ChatThreadEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertThread(thread: ChatThreadEntity)

    @Query("DELETE FROM chat_threads WHERE chatId = :chatId")
    suspend fun deleteThread(chatId: Long)

    @Query("SELECT * FROM chat_messages WHERE chatId = :chatId ORDER BY id ASC")
    fun observeMessages(chatId: Long): Flow<List<ChatMessageEntity>>

    @Query("SELECT * FROM chat_messages WHERE chatId = :chatId ORDER BY id ASC")
    suspend fun getMessagesOnce(chatId: Long): List<ChatMessageEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMessage(message: ChatMessageEntity): Long

    @Query("DELETE FROM chat_messages WHERE chatId = :chatId")
    suspend fun deleteMessagesForThread(chatId: Long)

    @Query("DELETE FROM chat_messages")
    suspend fun deleteAllMessages()

    @Query("DELETE FROM chat_threads")
    suspend fun deleteAllThreads()
}

@Dao
interface VaultDao {
    @Query("SELECT * FROM vault_documents ORDER BY updatedAt DESC")
    fun observeDocuments(): Flow<List<VaultDocumentEntity>>

    @Query("SELECT * FROM vault_documents ORDER BY updatedAt DESC")
    suspend fun getDocumentsOnce(): List<VaultDocumentEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertDocument(doc: VaultDocumentEntity)

    @Query("DELETE FROM vault_documents WHERE id = :id")
    suspend fun deleteDocument(id: String)
}

@Dao
interface WebsiteLoginDao {
    @Query("SELECT * FROM website_logins ORDER BY lastActiveAt DESC")
    fun observeLogins(): Flow<List<WebsiteLoginEntity>>

    @Query("SELECT * FROM website_logins ORDER BY lastActiveAt DESC")
    suspend fun getLoginsOnce(): List<WebsiteLoginEntity>

    @Query("SELECT * FROM website_logins WHERE domain = :domain LIMIT 1")
    suspend fun getLogin(domain: String): WebsiteLoginEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertLogin(item: WebsiteLoginEntity)

    @Query("DELETE FROM website_logins WHERE domain = :domain")
    suspend fun deleteLogin(domain: String)
}

@Dao
interface MemoryDao {
    @Query("SELECT * FROM agent_memory WHERE id = 1")
    fun observeMemory(): Flow<AgentMemoryEntity?>

    @Query("SELECT * FROM agent_memory WHERE id = 1")
    suspend fun getMemoryOnce(): AgentMemoryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMemory(memory: AgentMemoryEntity)
}

@Dao
interface NudgeDao {
    @Query("SELECT * FROM nudges ORDER BY updatedAt DESC")
    fun observeNudges(): Flow<List<NudgeEntity>>

    @Query("SELECT * FROM nudges ORDER BY updatedAt DESC")
    suspend fun getNudgesOnce(): List<NudgeEntity>

    @Query("SELECT * FROM nudges WHERE id = :id LIMIT 1")
    suspend fun getNudge(id: String): NudgeEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertNudge(nudge: NudgeEntity)

    @Query("DELETE FROM nudges WHERE id = :id")
    suspend fun deleteNudge(id: String)

    @Query("SELECT * FROM proactive_logs ORDER BY sentAt DESC LIMIT 20")
    fun observeProactiveLogs(): Flow<List<ProactiveLogEntity>>

    @Query("SELECT * FROM proactive_logs ORDER BY sentAt DESC LIMIT 20")
    suspend fun getProactiveLogsOnce(): List<ProactiveLogEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProactiveLog(log: ProactiveLogEntity)

    @Query("SELECT * FROM proactive_settings WHERE id = 1")
    fun observeProactiveSettings(): Flow<ProactiveSettingsEntity?>

    @Query("SELECT * FROM proactive_settings WHERE id = 1")
    suspend fun getProactiveSettingsOnce(): ProactiveSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProactiveSettings(settings: ProactiveSettingsEntity)
}

@Dao
interface IntegrationDao {
    @Query("SELECT * FROM integrations ORDER BY isConnected DESC, name ASC")
    fun observeIntegrations(): Flow<List<IntegrationEntity>>

    @Query("SELECT * FROM integrations ORDER BY isConnected DESC, name ASC")
    suspend fun getIntegrationsOnce(): List<IntegrationEntity>

    @Query("SELECT COUNT(*) FROM integrations")
    suspend fun countIntegrations(): Int

    @Query("SELECT * FROM integrations WHERE id = :id LIMIT 1")
    suspend fun getIntegration(id: String): IntegrationEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertIntegrations(items: List<IntegrationEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertIntegration(item: IntegrationEntity)
}
