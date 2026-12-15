package com.example.domain

import kotlinx.serialization.Serializable

@Serializable
enum class VaultPermission {
    ALLOWED,
    ASK_FIRST,
    BLOCKED;

    val label: String
        get() = when (this) {
            ALLOWED -> "Allowed"
            ASK_FIRST -> "Ask First"
            BLOCKED -> "Blocked"
        }
}

@Serializable
enum class VaultCategory(val wireName: String, val displayLabel: String) {
    GOVERNMENT_ID("government_id", "Government ID"),
    ADDRESS("address", "Address"),
    PERSONAL_INFO("personal_info", "Personal Info"),
    FINANCIAL("financial", "Financial"),
    OFFICIAL_RECORD("official_record", "Official Record"),
    IMPORTANT("important", "Important")
}

@Serializable
data class VaultDocument(
    val id: String,
    val heading: String,
    val description: String,
    val category: VaultCategory,
    val docType: String,
    val title: String,
    val holderName: String = "",
    val identifierNumber: String = "",
    val issuedBy: String = "",
    val validUntil: String = "",
    val notes: String = "",
    val fields: Map<String, String> = emptyMap(),
    val sourceImageUri: String? = null,
    val agentPermission: VaultPermission = VaultPermission.ALLOWED,
    val createdBy: String = "user",
    val createdAt: String,
    val updatedAt: String
)

@Serializable
enum class AuthMethod(val wireName: String, val displayLabel: String) {
    PASSWORD("password", "Fixed Password"),
    OTP_ONLY("otp_only", "OTP Only"),
    SESSION("session", "Browser Session")
}

@Serializable
enum class LoginStatus(val wireName: String, val displayLabel: String) {
    LOGGED_IN("logged_in", "Logged In"),
    LOGGED_OUT("logged_out", "Logged Out"),
    REVOKED("revoked", "Revoked")
}

@Serializable
data class WebsiteLoginItem(
    val domain: String,
    val siteName: String,
    val category: String,
    val loginStatus: LoginStatus = LoginStatus.LOGGED_IN,
    val accountHint: String = "",
    val cookieCount: Int = 0,
    val authCookies: List<String> = emptyList(),
    val hasLocalStorage: Boolean = false,
    val lastActiveAt: String,
    val revokedAt: String? = null,
    val authMethod: AuthMethod = AuthMethod.PASSWORD,
    val username: String = "",
    val email: String = "",
    val phone: String = "",
    val password: String = "",
    val hasPassword: Boolean = false,
    val accountName: String = "",
    val userId: String = "",
    val loginUrl: String = "",
    val notes: String = "",
    val autoRelogin: Boolean = true,
    val storedInSupabase: Boolean = false
)

@Serializable
data class IntegrationActionParam(
    val name: String,
    val type: String = "string",
    val description: String = "",
    val required: Boolean = false,
    val defaultValue: String = ""
)

@Serializable
data class IntegrationActionSchema(
    val slug: String,
    val name: String,
    val description: String,
    val parameters: List<IntegrationActionParam> = emptyList(),
    val sampleArgsJson: String = "{}"
)

@Serializable
data class IntegrationItem(
    val id: String,
    val provider: String,
    val name: String,
    val category: String,
    val authMode: String = "OAUTH2",
    val domain: String = "",
    val iconUrl: String = "",
    val description: String,
    val scopes: List<String> = emptyList(),
    val authUrl: String = "",
    val isConnected: Boolean = false,
    val connectedAccount: String? = null,
    val connectedAccountId: String? = null,
    val connectedAt: String? = null,
    val actionCount: Int = 0,
    val actions: List<IntegrationActionSchema> = emptyList()
)

@Serializable
data class AgentStepItem(
    val id: String,
    val toolName: String,
    val title: String,
    val detail: String = "",
    val status: String = "done" // running | done | error
)

@Serializable
data class UpiPayload(
    val upiUri: String,
    val payeeName: String = "Merchant",
    val payeeVpa: String = "",
    val amount: String = "",
    val refId: String = "",
    val txnId: String = "",
    val currency: String = "INR"
)

@Serializable
data class AskUserPrompt(
    val id: String,
    val question: String,
    val options: List<String> = emptyList(),
    val allowMultiple: Boolean = false,
    val customInputPlaceholder: String = "Write a custom response...",
    val contextTitle: String = "Input Needed",
    val answered: Boolean = false,
    val userAnswer: String = ""
)

@Serializable
enum class PreferredPaymentApp(
    val wireName: String,
    val displayName: String,
    val subtitle: String
) {
    GOOGLE_PAY("gpay", "Google Pay", "Pay directly with Google Pay · Other UPI apps available"),
    PAYTM("paytm", "Paytm", "Pay directly with Paytm · Other UPI apps available"),
    PHONEPE("phonepe", "PhonePe", "Pay directly with PhonePe · Other UPI apps available"),
    ALL_UPI("all", "Show all UPI apps", "Display Google Pay, PhonePe, Paytm & Other UPI apps");

    companion object {
        fun fromWireName(raw: String?): PreferredPaymentApp =
            entries.find { it.wireName.equals(raw?.trim(), ignoreCase = true) } ?: GOOGLE_PAY
    }
}

@Serializable
data class LiveTaskCardPayload(
    val appName: String = "ConfirmTkt",
    val subtitle: String = "Selecting seat...",
    val cardType: String = "train_seat", // train_seat | commerce | browser_screenshot | generic
    val depTime: String = "06:05",
    val depCode: String = "NDLS",
    val arrTime: String = "10:30",
    val arrCode: String = "JP",
    val coachLabel: String = "COACH C3",
    val selectedSeatCode: String = "A5",
    val seatNumberLabel: String = "14",
    val priceAmount: String = "419",
    val summaryLines: List<String> = emptyList(),
    val screenshotUrl: String = "",
    val liveUrl: String = "",
    val sandboxId: String = "",
    val requiresManualAction: Boolean = false
)

@Serializable
data class CheckoutBreakdownLine(
    val label: String,
    val amount: String,
    val isDiscount: Boolean = false
)

@Serializable
data class CheckoutBreakdownPayload(
    val merchantName: String = "",
    val lines: List<CheckoutBreakdownLine> = emptyList(),
    val removedExtras: List<String> = emptyList(),
    val totalSavings: String = "",
    val totalPayable: String = ""
)

@Serializable
enum class ChatRole {
    USER,
    ASSISTANT
}

@Serializable
data class ChatMessageItem(
    val id: Long = 0,
    val chatId: Long,
    val role: ChatRole,
    val text: String,
    val attachmentName: String? = null,
    val attachmentUri: String? = null,
    val attachmentMime: String? = null,
    val steps: List<AgentStepItem> = emptyList(),
    val liveCard: LiveTaskCardPayload? = null,
    val checkoutBreakdown: CheckoutBreakdownPayload? = null,
    val upiPayload: UpiPayload? = null,
    val askUserPrompt: AskUserPrompt? = null,
    val isError: Boolean = false,
    val createdAt: String
)

@Serializable
data class ChatThreadItem(
    val chatId: Long,
    val title: String,
    val preview: String,
    val tag: String = "General",
    val pinned: Boolean = false,
    val customTitle: Boolean = false,
    val messageCount: Int = 0,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
enum class NudgeType(val wireName: String) {
    RECURRING("recurring"),
    ONE_TIME("one_time")
}

@Serializable
enum class NudgeFrequency(val wireName: String, val label: String) {
    DAILY("daily", "Daily"),
    WEEKLY("weekly", "Weekly"),
    THREE_X_DAILY("3x_daily", "3x Daily"),
    WEEKDAYS("weekdays", "Weekdays"),
    ONCE("once", "One-Time")
}

@Serializable
enum class NudgeStatus(val wireName: String, val label: String) {
    ACTIVE("active", "Active"),
    PAUSED("paused", "Paused"),
    COMPLETED("completed", "Completed")
}

@Serializable
data class AgentNudgeItem(
    val id: String,
    val title: String,
    val instruction: String,
    val nudgeType: NudgeType = NudgeType.RECURRING,
    val frequency: NudgeFrequency = NudgeFrequency.DAILY,
    val daysOfWeek: List<Int> = emptyList(),
    val timesOfDay: List<String> = listOf("09:00"),
    val scheduledAt: String? = null,
    val scheduledDateLabel: String? = null,
    val category: String = "Daily Routine",
    val status: NudgeStatus = NudgeStatus.ACTIVE,
    val completedAt: String? = null,
    val lastRunAt: String? = null,
    val lastRunSummary: String? = null,
    val runCount: Int = 0,
    val createdBy: String = "user",
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class ProactiveCheckInLog(
    val id: String,
    val slot: String,
    val dateKey: String,
    val sentAt: String,
    val message: String,
    val contextSources: List<String> = emptyList(),
    val actionSuggested: String? = null
)

@Serializable
data class ProactiveSlot(
    val id: String,
    val label: String,
    val time: String,
    val description: String
)

@Serializable
data class ProactiveConfig(
    val enabled: Boolean = true,
    val slots: List<ProactiveSlot> = listOf(
        ProactiveSlot("morning", "Morning Check", "09:00", "Daily routine & pending tasks"),
        ProactiveSlot("afternoon", "Afternoon Pulse", "14:00", "Orders, emails & calendar scan"),
        ProactiveSlot("evening", "Evening Wrap", "20:00", "Next-day nudges & reminders")
    ),
    val lastEvaluatedAt: String? = null,
    val lastProactiveSentAt: String? = null,
    val recentLogs: List<ProactiveCheckInLog> = emptyList()
)

@Serializable
data class AgentMemoryState(
    val content: String = "",
    val updatedAt: String = ""
)

enum class DashboardTab(val label: String) {
    CHAT("Chat"),
    INTEGRATIONS("Apps"),
    NUDGES("Nudges"),
    CONTROL("Control Center"),
    VAULT("Personal Vault"),
    MEMORY("Memory & Data")
}
