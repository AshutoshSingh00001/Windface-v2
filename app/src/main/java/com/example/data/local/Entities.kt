package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.domain.AgentMemoryState
import com.example.domain.AgentNudgeItem
import com.example.domain.AgentStepItem
import com.example.domain.AskUserPrompt
import com.example.domain.AuthMethod
import com.example.domain.ChatMessageItem
import com.example.domain.ChatRole
import com.example.domain.ChatThreadItem
import com.example.domain.CheckoutBreakdownPayload
import com.example.domain.IntegrationActionSchema
import com.example.domain.IntegrationItem
import com.example.domain.LiveTaskCardPayload
import com.example.domain.LoginStatus
import com.example.domain.NudgeFrequency
import com.example.domain.NudgeStatus
import com.example.domain.NudgeType
import com.example.domain.ProactiveCheckInLog
import com.example.domain.UpiPayload
import com.example.domain.VaultCategory
import com.example.domain.VaultDocument
import com.example.domain.VaultPermission
import com.example.domain.WebsiteLoginItem
import kotlinx.serialization.json.Json

val WindfaceJson = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
    isLenient = true
}

@Entity(tableName = "chat_threads")
data class ChatThreadEntity(
    @PrimaryKey val chatId: Long,
    val title: String,
    val preview: String,
    val tag: String,
    val pinned: Boolean,
    val customTitle: Boolean,
    val messageCount: Int,
    val createdAt: String,
    val updatedAt: String
)

@Entity(tableName = "chat_messages")
data class ChatMessageEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val chatId: Long,
    val role: String,
    val text: String,
    val attachmentName: String?,
    val attachmentUri: String?,
    val attachmentMime: String?,
    val stepsJson: String,
    val liveCardJson: String? = null,
    val checkoutBreakdownJson: String? = null,
    val upiPayloadJson: String?,
    val askUserPromptJson: String?,
    val isError: Boolean,
    val createdAt: String
)

@Entity(tableName = "vault_documents")
data class VaultDocumentEntity(
    @PrimaryKey val id: String,
    val heading: String,
    val description: String,
    val category: String,
    val docType: String,
    val title: String,
    val holderName: String,
    val identifierNumber: String,
    val issuedBy: String,
    val validUntil: String,
    val notes: String,
    val fieldsJson: String,
    val sourceImageUri: String?,
    val agentPermission: String,
    val createdBy: String,
    val createdAt: String,
    val updatedAt: String
)

@Entity(tableName = "website_logins")
data class WebsiteLoginEntity(
    @PrimaryKey val domain: String,
    val siteName: String,
    val category: String,
    val loginStatus: String,
    val accountHint: String,
    val cookieCount: Int,
    val authCookiesJson: String,
    val hasLocalStorage: Boolean,
    val lastActiveAt: String,
    val revokedAt: String?,
    val authMethod: String,
    val username: String,
    val email: String,
    val phone: String,
    val password: String,
    val hasPassword: Boolean,
    val accountName: String,
    val userId: String,
    val loginUrl: String,
    val notes: String,
    val autoRelogin: Boolean,
    val storedInSupabase: Boolean
)

@Entity(tableName = "agent_memory")
data class AgentMemoryEntity(
    @PrimaryKey val id: Int = 1,
    val content: String,
    val updatedAt: String
)

@Entity(tableName = "nudges")
data class NudgeEntity(
    @PrimaryKey val id: String,
    val title: String,
    val instruction: String,
    val nudgeType: String,
    val frequency: String,
    val daysOfWeekJson: String,
    val timesOfDayJson: String,
    val scheduledAt: String?,
    val scheduledDateLabel: String?,
    val category: String,
    val status: String,
    val completedAt: String?,
    val lastRunAt: String?,
    val lastRunSummary: String?,
    val runCount: Int,
    val createdBy: String,
    val createdAt: String,
    val updatedAt: String
)

@Entity(tableName = "proactive_logs")
data class ProactiveLogEntity(
    @PrimaryKey val id: String,
    val slot: String,
    val dateKey: String,
    val sentAt: String,
    val message: String,
    val contextSourcesJson: String,
    val actionSuggested: String?
)

@Entity(tableName = "proactive_settings")
data class ProactiveSettingsEntity(
    @PrimaryKey val id: Int = 1,
    val enabled: Boolean,
    val lastEvaluatedAt: String?,
    val lastProactiveSentAt: String?
)

@Entity(tableName = "integrations")
data class IntegrationEntity(
    @PrimaryKey val id: String,
    val provider: String,
    val name: String,
    val category: String,
    val authMode: String,
    val domain: String,
    val iconUrl: String,
    val description: String,
    val scopesJson: String,
    val authUrl: String,
    val isConnected: Boolean,
    val connectedAccount: String?,
    val connectedAccountId: String?,
    val connectedAt: String?,
    val actionCount: Int,
    val actionsJson: String
)

fun ChatThreadEntity.toDomain() = ChatThreadItem(
    chatId = chatId,
    title = title,
    preview = preview,
    tag = tag,
    pinned = pinned,
    customTitle = customTitle,
    messageCount = messageCount,
    createdAt = createdAt,
    updatedAt = updatedAt
)

fun ChatThreadItem.toEntity() = ChatThreadEntity(
    chatId = chatId,
    title = title,
    preview = preview,
    tag = tag,
    pinned = pinned,
    customTitle = customTitle,
    messageCount = messageCount,
    createdAt = createdAt,
    updatedAt = updatedAt
)

fun ChatMessageEntity.toDomain(): ChatMessageItem {
    val steps = runCatching {
        WindfaceJson.decodeFromString<List<AgentStepItem>>(stepsJson)
    }.getOrDefault(emptyList())
    val liveCard = liveCardJson?.let {
        runCatching { WindfaceJson.decodeFromString<LiveTaskCardPayload>(it) }.getOrNull()
    }
    val breakdown = checkoutBreakdownJson?.let {
        runCatching { WindfaceJson.decodeFromString<CheckoutBreakdownPayload>(it) }.getOrNull()
    }
    val upi = upiPayloadJson?.let {
        runCatching { WindfaceJson.decodeFromString<UpiPayload>(it) }.getOrNull()
    }
    val ask = askUserPromptJson?.let {
        runCatching { WindfaceJson.decodeFromString<AskUserPrompt>(it) }.getOrNull()
    }
    return ChatMessageItem(
        id = id,
        chatId = chatId,
        role = if (role == "USER") ChatRole.USER else ChatRole.ASSISTANT,
        text = text,
        attachmentName = attachmentName,
        attachmentUri = attachmentUri,
        attachmentMime = attachmentMime,
        steps = steps,
        liveCard = liveCard,
        checkoutBreakdown = breakdown,
        upiPayload = upi,
        askUserPrompt = ask,
        isError = isError,
        createdAt = createdAt
    )
}

fun ChatMessageItem.toEntity() = ChatMessageEntity(
    id = id,
    chatId = chatId,
    role = role.name,
    text = text,
    attachmentName = attachmentName,
    attachmentUri = attachmentUri,
    attachmentMime = attachmentMime,
    stepsJson = WindfaceJson.encodeToString(steps),
    liveCardJson = liveCard?.let { WindfaceJson.encodeToString(it) },
    checkoutBreakdownJson = checkoutBreakdown?.let { WindfaceJson.encodeToString(it) },
    upiPayloadJson = upiPayload?.let { WindfaceJson.encodeToString(it) },
    askUserPromptJson = askUserPrompt?.let { WindfaceJson.encodeToString(it) },
    isError = isError,
    createdAt = createdAt
)

fun VaultDocumentEntity.toDomain(): VaultDocument {
    val cat = VaultCategory.entries.find { it.wireName == category } ?: VaultCategory.PERSONAL_INFO
    val perm = VaultPermission.entries.find { it.name == agentPermission } ?: VaultPermission.ALLOWED
    val fields = runCatching {
        WindfaceJson.decodeFromString<Map<String, String>>(fieldsJson)
    }.getOrDefault(emptyMap())
    return VaultDocument(
        id = id,
        heading = heading,
        description = description,
        category = cat,
        docType = docType,
        title = title,
        holderName = holderName,
        identifierNumber = identifierNumber,
        issuedBy = issuedBy,
        validUntil = validUntil,
        notes = notes,
        fields = fields,
        sourceImageUri = sourceImageUri,
        agentPermission = perm,
        createdBy = createdBy,
        createdAt = createdAt,
        updatedAt = updatedAt
    )
}

fun VaultDocument.toEntity() = VaultDocumentEntity(
    id = id,
    heading = heading,
    description = description,
    category = category.wireName,
    docType = docType,
    title = title,
    holderName = holderName,
    identifierNumber = identifierNumber,
    issuedBy = issuedBy,
    validUntil = validUntil,
    notes = notes,
    fieldsJson = WindfaceJson.encodeToString(fields),
    sourceImageUri = sourceImageUri,
    agentPermission = agentPermission.name,
    createdBy = createdBy,
    createdAt = createdAt,
    updatedAt = updatedAt
)

fun WebsiteLoginEntity.toDomain(): WebsiteLoginItem {
    val cookies = runCatching {
        WindfaceJson.decodeFromString<List<String>>(authCookiesJson)
    }.getOrDefault(emptyList())
    val status = LoginStatus.entries.find { it.wireName == loginStatus } ?: LoginStatus.LOGGED_IN
    val method = AuthMethod.entries.find { it.wireName == authMethod } ?: AuthMethod.PASSWORD
    return WebsiteLoginItem(
        domain = domain,
        siteName = siteName,
        category = category,
        loginStatus = status,
        accountHint = accountHint,
        cookieCount = cookieCount,
        authCookies = cookies,
        hasLocalStorage = hasLocalStorage,
        lastActiveAt = lastActiveAt,
        revokedAt = revokedAt,
        authMethod = method,
        username = username,
        email = email,
        phone = phone,
        password = password,
        hasPassword = hasPassword,
        accountName = accountName,
        userId = userId,
        loginUrl = loginUrl,
        notes = notes,
        autoRelogin = autoRelogin,
        storedInSupabase = storedInSupabase
    )
}

fun WebsiteLoginItem.toEntity() = WebsiteLoginEntity(
    domain = domain,
    siteName = siteName,
    category = category,
    loginStatus = loginStatus.wireName,
    accountHint = accountHint,
    cookieCount = cookieCount,
    authCookiesJson = WindfaceJson.encodeToString(authCookies),
    hasLocalStorage = hasLocalStorage,
    lastActiveAt = lastActiveAt,
    revokedAt = revokedAt,
    authMethod = authMethod.wireName,
    username = username,
    email = email,
    phone = phone,
    password = password,
    hasPassword = hasPassword,
    accountName = accountName,
    userId = userId,
    loginUrl = loginUrl,
    notes = notes,
    autoRelogin = autoRelogin,
    storedInSupabase = storedInSupabase
)

fun NudgeEntity.toDomain(): AgentNudgeItem {
    val type = NudgeType.entries.find { it.wireName == nudgeType } ?: NudgeType.RECURRING
    val freq = NudgeFrequency.entries.find { it.wireName == frequency } ?: NudgeFrequency.DAILY
    val st = NudgeStatus.entries.find { it.wireName == status } ?: NudgeStatus.ACTIVE
    val days = runCatching { WindfaceJson.decodeFromString<List<Int>>(daysOfWeekJson) }.getOrDefault(emptyList())
    val times = runCatching { WindfaceJson.decodeFromString<List<String>>(timesOfDayJson) }.getOrDefault(listOf("09:00"))
    return AgentNudgeItem(
        id = id,
        title = title,
        instruction = instruction,
        nudgeType = type,
        frequency = freq,
        daysOfWeek = days,
        timesOfDay = times,
        scheduledAt = scheduledAt,
        scheduledDateLabel = scheduledDateLabel,
        category = category,
        status = st,
        completedAt = completedAt,
        lastRunAt = lastRunAt,
        lastRunSummary = lastRunSummary,
        runCount = runCount,
        createdBy = createdBy,
        createdAt = createdAt,
        updatedAt = updatedAt
    )
}

fun AgentNudgeItem.toEntity() = NudgeEntity(
    id = id,
    title = title,
    instruction = instruction,
    nudgeType = nudgeType.wireName,
    frequency = frequency.wireName,
    daysOfWeekJson = WindfaceJson.encodeToString(daysOfWeek),
    timesOfDayJson = WindfaceJson.encodeToString(timesOfDay),
    scheduledAt = scheduledAt,
    scheduledDateLabel = scheduledDateLabel,
    category = category,
    status = status.wireName,
    completedAt = completedAt,
    lastRunAt = lastRunAt,
    lastRunSummary = lastRunSummary,
    runCount = runCount,
    createdBy = createdBy,
    createdAt = createdAt,
    updatedAt = updatedAt
)

fun ProactiveLogEntity.toDomain(): ProactiveCheckInLog {
    val sources = runCatching {
        WindfaceJson.decodeFromString<List<String>>(contextSourcesJson)
    }.getOrDefault(emptyList())
    return ProactiveCheckInLog(
        id = id,
        slot = slot,
        dateKey = dateKey,
        sentAt = sentAt,
        message = message,
        contextSources = sources,
        actionSuggested = actionSuggested
    )
}

fun ProactiveCheckInLog.toEntity() = ProactiveLogEntity(
    id = id,
    slot = slot,
    dateKey = dateKey,
    sentAt = sentAt,
    message = message,
    contextSourcesJson = WindfaceJson.encodeToString(contextSources),
    actionSuggested = actionSuggested
)

fun IntegrationEntity.toDomain(): IntegrationItem {
    val scopes = runCatching {
        WindfaceJson.decodeFromString<List<String>>(scopesJson)
    }.getOrDefault(emptyList())
    val actions = runCatching {
        WindfaceJson.decodeFromString<List<IntegrationActionSchema>>(actionsJson)
    }.getOrDefault(emptyList())
    return IntegrationItem(
        id = id,
        provider = provider,
        name = name,
        category = category,
        authMode = authMode,
        domain = domain,
        iconUrl = iconUrl,
        description = description,
        scopes = scopes,
        authUrl = authUrl,
        isConnected = isConnected,
        connectedAccount = connectedAccount,
        connectedAccountId = connectedAccountId,
        connectedAt = connectedAt,
        actionCount = actionCount,
        actions = actions
    )
}

fun IntegrationItem.toEntity() = IntegrationEntity(
    id = id,
    provider = provider,
    name = name,
    category = category,
    authMode = authMode,
    domain = domain,
    iconUrl = iconUrl,
    description = description,
    scopesJson = WindfaceJson.encodeToString(scopes),
    authUrl = authUrl,
    isConnected = isConnected,
    connectedAccount = connectedAccount,
    connectedAccountId = connectedAccountId,
    connectedAt = connectedAt,
    actionCount = actionCount,
    actionsJson = WindfaceJson.encodeToString(actions)
)
