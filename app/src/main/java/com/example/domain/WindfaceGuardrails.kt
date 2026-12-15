package com.example.domain

import android.net.Uri
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object WindfaceGuardrails {

    private val TRACKER_DOMAINS = setOf(
        "doubleclick.net", "demdex.net", "googlesyndication.com", "googleadservices.com",
        "google-analytics.com", "googletagmanager.com", "googletagservices.com", "gstatic.com",
        "googleapis.com", "facebook.net", "fbcdn.net", "clarity.ms", "criteo.com",
        "criteo.net", "adnxs.com", "taboola.com", "outbrain.com", "hotjar.com",
        "mixpanel.com", "segment.io", "segment.com", "amplitude.com", "sentry.io",
        "newrelic.com", "cloudflare.com", "branch.io", "app.link", "appsflyer.com",
        "adjust.com", "clevertap.com", "moengage.com", "webengage.com", "onesignal.com"
    )

    val SITE_LABELS: Map<String, Pair<String, String>> = mapOf(
        "blinkit.com" to ("Blinkit" to "Quick Commerce"),
        "zomato.com" to ("Zomato / Zpaykit" to "Food & Payments"),
        "swiggy.com" to ("Swiggy" to "Food & Instamart"),
        "zeptonow.com" to ("Zepto" to "Quick Commerce"),
        "amazon.in" to ("Amazon India" to "E-Commerce"),
        "amazon.com" to ("Amazon" to "E-Commerce"),
        "flipkart.com" to ("Flipkart" to "E-Commerce"),
        "bigbasket.com" to ("BigBasket" to "Grocery"),
        "jiomart.com" to ("JioMart" to "Grocery & Retail"),
        "myntra.com" to ("Myntra" to "Fashion & Apparel"),
        "ajio.com" to ("AJIO" to "Fashion & Apparel"),
        "nykaa.com" to ("Nykaa" to "Beauty & Personal Care"),
        "meesho.com" to ("Meesho" to "E-Commerce"),
        "irctc.co.in" to ("IRCTC" to "Railways & Travel"),
        "confirmtkt.com" to ("ConfirmTkt" to "Railways & Travel"),
        "makemytrip.com" to ("MakeMyTrip" to "Travel & Bookings"),
        "parivahan.gov.in" to ("Parivahan Sewa" to "Government Portal"),
        "incometax.gov.in" to ("Income Tax India" to "Government Portal"),
        "jio.com" to ("Jio" to "Telecom & Recharges"),
        "airtel.in" to ("Airtel" to "Telecom & Recharges"),
        "github.com" to ("GitHub" to "Developer Platform"),
        "google.com" to ("Google Account" to "Identity & Search")
    )

    fun normalizeBaseDomain(rawDomain: String): String {
        val clean = rawDomain.trim()
            .lowercase(Locale.ROOT)
            .replace(Regex("^\\.+"), "")
            .replace(Regex("^https?://"), "")
            .substringBefore("/")
            .substringBefore(":")
        if (clean.isEmpty()) return ""
        val parts = clean.split(".")
        if (parts.size >= 3 && (parts[parts.size - 2] == "co" || parts[parts.size - 2] == "com")) {
            return parts.takeLast(3).joinToString(".")
        }
        if (parts.size >= 2) {
            return parts.takeLast(2).joinToString(".")
        }
        return clean
    }

    fun isTrackerOrInfraDomain(baseDomain: String): Boolean {
        if (baseDomain.isBlank()) return true
        if (TRACKER_DOMAINS.contains(baseDomain)) return true
        return baseDomain.endsWith(".doubleclick.net") ||
            baseDomain.endsWith(".demdex.net") ||
            baseDomain.endsWith(".googlesyndication.com") ||
            baseDomain.endsWith(".google-analytics.com")
    }

    /**
     * Strict OTP Exclusion Guardrail ported from dashboard_store.ts:
     * Rejects 4-8 digit pure numeric codes and temporary OTP strings from being stored as fixed passwords.
     */
    fun isOtpLikePassword(candidate: String): Boolean {
        val trimmed = candidate.trim()
        if (trimmed.isEmpty()) return false
        if (Regex("^\\d{4,8}$").matches(trimmed)) return true
        if (Regex("(?i)^(?:otp|code|pin)[\\s:-]*\\d{4,8}$").matches(trimmed)) return true
        return false
    }

    /**
     * Ported from dashboard_store.ts `isSinglePhoneOrLightweightFactCard`:
     * Ensures standalone phone numbers live in Persistent Agent Memory, reserving Vault for rich multi-field records.
     */
    fun checkSinglePhoneLightweightCard(
        heading: String,
        docType: String,
        category: VaultCategory,
        identifierNumber: String,
        description: String,
        fields: Map<String, String>
    ): Pair<Boolean, String?> {
        if (category == VaultCategory.GOVERNMENT_ID ||
            category == VaultCategory.ADDRESS ||
            category == VaultCategory.FINANCIAL ||
            category == VaultCategory.OFFICIAL_RECORD
        ) {
            return false to null
        }

        val phoneHeadingRegex = Regex(
            "^(?:primary\\s+|personal\\s+|contact\\s*&?\\s*|login\\s+|user(?:'s)?\\s+|mobile\\s+|phone\\s+)*(?:phone|mobile|contact)\\s*(?:number|no\\.?|phone|info|details)?$",
            RegexOption.IGNORE_CASE
        )
        val phoneFieldKeyRegex = Regex(
            "^(?:phone|mobile|phone\\s*number|mobile\\s*number|contact|contact\\s*number|formatted|whatsapp|country\\s*code|primary\\s*phone)$",
            RegexOption.IGNORE_CASE
        )

        val nonEmptyFields = fields.entries.filter { it.value.isNotBlank() }
        val allFieldsPhoneOnly = nonEmptyFields.isNotEmpty() &&
            nonEmptyFields.all { phoneFieldKeyRegex.matches(it.key.trim()) }

        if (phoneHeadingRegex.matches(heading.trim()) ||
            phoneHeadingRegex.matches(docType.trim()) ||
            allFieldsPhoneOnly
        ) {
            val combined = "$identifierNumber $description ${nonEmptyFields.joinToString(" ") { it.value }}"
            val match = Regex("(?:\\+?91[\\s-]?)?([6-9]\\d{9})\\b").find(combined)
            val phone = match?.groupValues?.getOrNull(1) ?: identifierNumber.trim()
            val fact = if (phone.isNotBlank()) "User's login phone number: $phone" else null
            return true to fact
        }

        return false to null
    }

    fun isEphemeralStopDirective(line: String): Boolean {
        val clean = line.trim().lowercase(Locale.ROOT)
        return clean.contains("stop all") ||
            clean.contains("cancel task") ||
            clean.contains("abort current")
    }

    fun sanitizeAgentMemoryContent(rawContent: String): String {
        return rawContent.lines()
            .map { it.trimEnd() }
            .filter { line -> line.isBlank() || !isEphemeralStopDirective(line) }
            .joinToString("\n")
            .trim()
    }

    fun extractFirstUpiUri(text: String?): String? {
        if (text.isNullOrBlank()) return null
        val match = Regex("(upi://pay\\?[^\\s\"'>)\\]`]+)", RegexOption.IGNORE_CASE).find(text)
        return match?.groupValues?.getOrNull(1)?.trim()
    }

    fun parseUpiDetails(rawUri: String): UpiPayload? {
        val clean = rawUri.trim()
        if (!clean.lowercase(Locale.ROOT).startsWith("upi://")) return null
        return try {
            val uri = Uri.parse(clean)
            UpiPayload(
                upiUri = clean,
                payeeName = uri.getQueryParameter("pn")?.takeIf { it.isNotBlank() } ?: "Verified Merchant",
                payeeVpa = uri.getQueryParameter("pa").orEmpty(),
                amount = uri.getQueryParameter("am").orEmpty(),
                refId = uri.getQueryParameter("tr").orEmpty().ifBlank { uri.getQueryParameter("tid").orEmpty() },
                txnId = uri.getQueryParameter("tid").orEmpty(),
                currency = uri.getQueryParameter("cu")?.takeIf { it.isNotBlank() } ?: "INR"
            )
        } catch (_: Exception) {
            UpiPayload(upiUri = clean)
        }
    }

    data class UpiAppLinks(
        val genericUpi: String,
        val gpayUri: String,
        val phonepeUri: String,
        val paytmUri: String,
        val bhimUri: String
    )

    fun buildUpiDeepLinkUris(rawUri: String): UpiAppLinks {
        val clean = rawUri.trim()
        val query = clean.substringAfter("?", "")
        return UpiAppLinks(
            genericUpi = clean,
            gpayUri = "tez://upi/pay?$query",
            phonepeUri = "phonepe://pay?$query",
            paytmUri = "paytmmp://pay?$query",
            bhimUri = "bhim://upi/pay?$query"
        )
    }

    /**
     * Normalizes an E2B Cloud Desktop noVNC URL (or constructs one from a sandboxId)
     * with autoconnect=true and mobile-friendly resize=scale parameters.
     */
    fun normalizeE2bVncUrl(rawLiveUrl: String?, sandboxId: String?): String {
        val raw = rawLiveUrl?.trim().orEmpty()
        val sid = sandboxId?.trim().orEmpty()
        val base = when {
            raw.startsWith("https://", ignoreCase = true) || raw.startsWith("http://", ignoreCase = true) -> raw
            sid.isNotBlank() -> "https://6080-$sid.e2b.app/vnc.html"
            else -> return ""
        }
        return runCatching {
            val uri = Uri.parse(base)
            val isVnc = base.contains("vnc.html", ignoreCase = true) ||
                base.contains("e2b.app", ignoreCase = true) ||
                base.contains("e2b.dev", ignoreCase = true)
            if (!isVnc) return base
            val builder = uri.buildUpon()
            if (uri.getQueryParameter("autoconnect") == null) {
                builder.appendQueryParameter("autoconnect", "true")
            }
            if (uri.getQueryParameter("resize") == null) {
                builder.appendQueryParameter("resize", "scale")
            }
            if (uri.getQueryParameter("reconnect") == null) {
                builder.appendQueryParameter("reconnect", "true")
            }
            builder.build().toString()
        }.getOrElse { base }
    }

    /**
     * Returns true if a URL or domain belongs to internal E2B/noVNC sandbox infrastructure
     * that must never be displayed publicly in chat cards or address bars.
     */
    fun isInternalInfraUrl(raw: String?): Boolean {
        val lower = raw?.trim()?.lowercase(Locale.ROOT).orEmpty()
        if (lower.isBlank()) return false
        return lower.contains(".e2b.app") ||
            lower.contains(".e2b.dev") ||
            lower.contains("vnc.html") ||
            lower.contains("websockify") ||
            lower.contains("e2b cloud browser") ||
            lower.startsWith("6080-")
    }

    /**
     * Returns true ONLY when the agent explicitly asks the user to take over or perform
     * a manual step in the live browser (login, OTP, CAPTCHA, sign-in, manual verification).
     */
    fun requiresManualBrowserAction(text: String?): Boolean {
        val lower = text?.trim()?.lowercase(Locale.ROOT).orEmpty()
        if (lower.isBlank()) return false
        val triggers = listOf(
            "watch live",
            "open live browser",
            "live browser",
            "take over",
            "manual action",
            "manually",
            "solve the captcha",
            "complete the captcha",
            "captcha",
            "please log in",
            "please sign in",
            "log in to your",
            "sign in to your",
            "verify your identity",
            "complete verification",
            "enter the otp in the browser",
            "cloudflare",
            "human verification",
            "just a moment"
        )
        return triggers.any { lower.contains(it) }
    }

    /**
     * Parses itemized checkout fee breakdowns & removed unsolicited extras (e.g., tips/passes)
     * from Windface-v2 assistant checkout messages into a structured CheckoutBreakdownPayload.
     */
    fun parseCheckoutBreakdown(
        text: String,
        merchantFallback: String = ""
    ): CheckoutBreakdownPayload? {
        if (text.isBlank()) return null
        val lower = text.lowercase(Locale.ROOT)
        val hasFeeSignal = lower.contains("delivery") ||
            lower.contains("handling") ||
            lower.contains("platform fee") ||
            lower.contains("convenience fee") ||
            lower.contains("item total") ||
            lower.contains("subtotal") ||
            lower.contains("total payable") ||
            lower.contains("grand total") ||
            lower.contains("checkout summary") ||
            lower.contains("fee breakdown") ||
            lower.contains("price breakdown") ||
            lower.contains("removed") && lower.contains("saved")
        if (!hasFeeSignal) return null

        val lines = mutableListOf<CheckoutBreakdownLine>()
        val removedExtras = mutableListOf<String>()
        var totalPayable = ""
        var totalSavings = ""

        val feeLineRegex = Regex(
            "^\\s*(?:[-*•]+\\s*)?(?:\\*\\*)?([A-Za-z][A-Za-z0-9\\s&/+().-]{1,42}?)(?:\\*\\*)?\\s*[:–—-]\\s*(?:\\*\\*)?(-?\\s*(?:₹|Rs\\.?|INR)?\\s*\\d[\\d,]*(?:\\.\\d{1,2})?|FREE|Free|₹0)(?:\\*\\*)?.*$"
        )
        val removedRegex = Regex(
            "(?i)(?:removed|deselected|unchecked|opted out of)\\s+([^.\\n;]{3,65})(?:[^\\n]*?(?:saved|saving)\\s*(?:₹|Rs\\.?|INR)?\\s*(\\d[\\d,]*(?:\\.\\d{1,2})?))?"
        )
        val savedAmountRegex = Regex(
            "(?i)(?:saved|total savings|you save)\\s*[:–-]?\\s*(?:₹|Rs\\.?|INR)?\\s*(\\d[\\d,]*(?:\\.\\d{1,2})?)"
        )

        for (rawLine in text.lines()) {
            val trimmed = rawLine.trim()
            if (trimmed.isEmpty()) continue

            val remMatch = removedRegex.find(trimmed)
            if (remMatch != null) {
                val extra = remMatch.groupValues[1].trim().trimEnd(',', '.', '*', ':')
                if (extra.isNotBlank() && removedExtras.none { it.equals(extra, ignoreCase = true) }) {
                    removedExtras.add(extra)
                }
                val savedVal = remMatch.groupValues.getOrNull(2)?.trim().orEmpty()
                if (savedVal.isNotBlank() && totalSavings.isBlank()) {
                    totalSavings = savedVal
                }
                continue
            }

            val m = feeLineRegex.matchEntire(trimmed) ?: continue
            val rawLabel = m.groupValues[1].trim().replace("**", "").trim()
            val rawAmount = m.groupValues[2].trim().replace("**", "").trim()
            val labelLower = rawLabel.lowercase(Locale.ROOT)

            val isTotalRow = labelLower.contains("total payable") ||
                labelLower.contains("grand total") ||
                labelLower.contains("final total") ||
                labelLower.contains("amount payable") ||
                labelLower.contains("to pay") ||
                labelLower == "total" ||
                labelLower == "payable"
            val isDiscountRow = rawAmount.startsWith("-") ||
                labelLower.contains("discount") ||
                labelLower.contains("coupon") ||
                labelLower.contains("savings") ||
                labelLower.contains("cashback") ||
                labelLower.contains("offer")

            val formattedAmount = when {
                rawAmount.equals("free", ignoreCase = true) -> "FREE"
                rawAmount.startsWith("-") -> {
                    val num = rawAmount.removePrefix("-").trim().removePrefix("₹").replace(Regex("^(?i)(?:Rs\\.?|INR)\\s*"), "").trim()
                    "-₹$num"
                }
                else -> {
                    val num = rawAmount.removePrefix("₹").replace(Regex("^(?i)(?:Rs\\.?|INR)\\s*"), "").trim()
                    "₹$num"
                }
            }

            if (isTotalRow) {
                totalPayable = formattedAmount.removePrefix("₹")
            } else {
                val isValidFeeLabel = labelLower.contains("item") ||
                    labelLower.contains("subtotal") ||
                    labelLower.contains("delivery") ||
                    labelLower.contains("handling") ||
                    labelLower.contains("platform") ||
                    labelLower.contains("convenience") ||
                    labelLower.contains("tax") ||
                    labelLower.contains("gst") ||
                    labelLower.contains("fee") ||
                    labelLower.contains("charge") ||
                    labelLower.contains("packaging") ||
                    labelLower.contains("surge") ||
                    labelLower.contains("rain") ||
                    labelLower.contains("tip") ||
                    labelLower.contains("discount") ||
                    labelLower.contains("coupon") ||
                    labelLower.contains("fare") ||
                    labelLower.contains("ticket") ||
                    labelLower.contains("mrp")
                if (isValidFeeLabel && lines.size < 8) {
                    lines.add(
                        CheckoutBreakdownLine(
                            label = rawLabel,
                            amount = formattedAmount,
                            isDiscount = isDiscountRow
                        )
                    )
                }
            }
        }

        if (totalSavings.isBlank()) {
            savedAmountRegex.find(text)?.groupValues?.getOrNull(1)?.let { totalSavings = it }
        }

        if (lines.size < 2 && removedExtras.isEmpty()) return null
        if (lines.isEmpty() && totalPayable.isBlank()) return null

        val detectedMerchant = merchantFallback.ifBlank {
            SITE_LABELS.values.firstOrNull { (name, _) ->
                lower.contains(name.substringBefore(" ").lowercase(Locale.ROOT))
            }?.first ?: "Checkout"
        }

        return CheckoutBreakdownPayload(
            merchantName = detectedMerchant,
            lines = lines,
            removedExtras = removedExtras,
            totalSavings = totalSavings,
            totalPayable = totalPayable
        )
    }

    data class ParsedNudgeSchedule(
        val nudgeType: NudgeType,
        val frequency: NudgeFrequency,
        val daysOfWeek: List<Int>,
        val timesOfDay: List<String>,
        val scheduledAt: String? = null,
        val scheduledDateLabel: String? = null
    )

    private val MONTHS = mapOf(
        "jan" to 1, "january" to 1,
        "feb" to 2, "february" to 2,
        "mar" to 3, "march" to 3,
        "apr" to 4, "april" to 4,
        "may" to 5,
        "jun" to 6, "june" to 6,
        "jul" to 7, "july" to 7,
        "aug" to 8, "august" to 8,
        "sep" to 9, "sept" to 9, "september" to 9,
        "oct" to 10, "october" to 10,
        "nov" to 11, "november" to 11,
        "dec" to 12, "december" to 12
    )

    fun parseNaturalNudgeSchedule(text: String): ParsedNudgeSchedule {
        val lower = text.lowercase(Locale.ROOT)
        val zone = ZoneId.of("Asia/Kolkata")
        val now = LocalDateTime.now(zone)

        // Extract time like "9pm", "09:30 am", "14:00"
        var hour = 9
        var minute = 0
        val timeRegex = Regex("\\b(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm)?\\b", RegexOption.IGNORE_CASE)
        val timeMatch = timeRegex.findAll(lower).firstOrNull { m ->
            val h = m.groupValues[1].toIntOrNull() ?: -1
            val hasColonOrMeridiem = m.groupValues[2].isNotEmpty() || m.groupValues[3].isNotEmpty()
            hasColonOrMeridiem && h in 0..23
        }
        if (timeMatch != null) {
            var h = timeMatch.groupValues[1].toIntOrNull() ?: 9
            val min = timeMatch.groupValues[2].toIntOrNull() ?: 0
            val ampm = timeMatch.groupValues[3].lowercase(Locale.ROOT)
            if (ampm == "pm" && h < 12) h += 12
            if (ampm == "am" && h == 12) h = 0
            hour = h.coerceIn(0, 23)
            minute = min.coerceIn(0, 59)
        }
        val formattedTime = String.format(Locale.ROOT, "%02d:%02d", hour, minute)

        // Check for fixed date ("2 November", "15 Nov 2026", "tomorrow", "today")
        val dateMatch = Regex("\\b(\\d{1,2})\\s+([a-z]{3,9})(?:\\s+(\\d{4}))?\\b").find(lower)
        val matchedMonth = dateMatch?.groupValues?.getOrNull(2)?.let { MONTHS[it] }
        if (dateMatch != null && matchedMonth != null) {
            val day = dateMatch.groupValues[1].toIntOrNull()?.coerceIn(1, 31) ?: 1
            val year = dateMatch.groupValues[3].toIntOrNull() ?: now.year
            val targetDate = runCatching { LocalDate.of(year, matchedMonth, day) }.getOrElse { now.toLocalDate() }
            val dt = targetDate.atTime(hour, minute)
            val iso = dt.format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm", Locale.ROOT))
            val label = dt.format(DateTimeFormatter.ofPattern("d MMM yyyy 'at' hh:mm a", Locale.ROOT)) + " IST"
            return ParsedNudgeSchedule(
                nudgeType = NudgeType.ONE_TIME,
                frequency = NudgeFrequency.ONCE,
                daysOfWeek = emptyList(),
                timesOfDay = listOf(formattedTime),
                scheduledAt = iso,
                scheduledDateLabel = label
            )
        }

        if (lower.contains("tomorrow")) {
            val dt = now.toLocalDate().plusDays(1).atTime(hour, minute)
            val iso = dt.format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm", Locale.ROOT))
            val label = dt.format(DateTimeFormatter.ofPattern("d MMM yyyy 'at' hh:mm a", Locale.ROOT)) + " IST"
            return ParsedNudgeSchedule(
                nudgeType = NudgeType.ONE_TIME,
                frequency = NudgeFrequency.ONCE,
                daysOfWeek = emptyList(),
                timesOfDay = listOf(formattedTime),
                scheduledAt = iso,
                scheduledDateLabel = label
            )
        }

        // Check recurring patterns
        if (lower.contains("3x") || lower.contains("three times")) {
            return ParsedNudgeSchedule(
                nudgeType = NudgeType.RECURRING,
                frequency = NudgeFrequency.THREE_X_DAILY,
                daysOfWeek = emptyList(),
                timesOfDay = listOf("09:00", "14:00", "20:00")
            )
        }

        if (lower.contains("weekday")) {
            return ParsedNudgeSchedule(
                nudgeType = NudgeType.RECURRING,
                frequency = NudgeFrequency.WEEKDAYS,
                daysOfWeek = listOf(1, 2, 3, 4, 5),
                timesOfDay = listOf(formattedTime)
            )
        }

        val dayKeywords = mapOf(
            "sunday" to 0, "sun" to 0,
            "monday" to 1, "mon" to 1,
            "tuesday" to 2, "tue" to 2,
            "wednesday" to 3, "wed" to 3,
            "thursday" to 4, "thu" to 4,
            "friday" to 5, "fri" to 5,
            "saturday" to 6, "sat" to 6
        )
        val matchedDays = dayKeywords.entries
            .filter { Regex("\\b${it.key}\\b").containsMatchIn(lower) }
            .map { it.value }
            .distinct()
            .sorted()

        if (lower.contains("weekly") || matchedDays.isNotEmpty()) {
            return ParsedNudgeSchedule(
                nudgeType = NudgeType.RECURRING,
                frequency = NudgeFrequency.WEEKLY,
                daysOfWeek = matchedDays.ifEmpty { listOf(1) },
                timesOfDay = listOf(formattedTime)
            )
        }

        return ParsedNudgeSchedule(
            nudgeType = NudgeType.RECURRING,
            frequency = NudgeFrequency.DAILY,
            daysOfWeek = emptyList(),
            timesOfDay = listOf(formattedTime)
        )
    }

    fun formatWeeklyDaysLabel(daysOfWeek: List<Int>): String {
        val names = listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat")
        if (daysOfWeek.isEmpty()) return "Weekly"
        return daysOfWeek.sorted().mapNotNull { names.getOrNull(it) }.joinToString(", ")
    }

    fun nowIso(): String = Instant.now().toString()

    fun isConfiguredSecret(value: String?): Boolean {
        val clean = value?.trim().orEmpty()
        return clean.isNotEmpty() && !clean.endsWith("_DEFAULT_VALUE")
    }

    const val MAX_TASK_TITLE_LENGTH = 24

    private val LEADING_FILLER_REGEX = Regex(
        "^(?:hey\\s+windface[,\\s]+|windface[,\\s]+|please\\s+|can\\s+you\\s+(?:please\\s+)?|could\\s+you\\s+(?:please\\s+)?|help\\s+me\\s+(?:to\\s+)?|i\\s+want\\s+to\\s+|i\\s+need\\s+to\\s+)",
        RegexOption.IGNORE_CASE
    )

    private val TRAILING_CONNECTORS = setOf(
        "a", "an", "the", "to", "for", "of", "on", "in", "at", "by", "with",
        "from", "about", "and", "or", "my", "me", "is", "are", "this", "that"
    )

    /**
     * Produces a crisp, short sidebar task title capped at [maxChars] without ever adding "...".
     * Trims cleanly on word boundaries and drops dangling trailing connectors or punctuation.
     */
    fun formatShortTaskTitle(
        raw: String,
        maxChars: Int = MAX_TASK_TITLE_LENGTH,
        fallback: String = "New Task"
    ): String {
        val firstLine = raw.lineSequence()
            .map { it.trim() }
            .firstOrNull { it.isNotEmpty() }
            .orEmpty()
            .replace(Regex("\\s+"), " ")
            .replace(Regex("[.…]+$"), "")
            .trim()
        if (firstLine.isEmpty()) return fallback

        val withoutFiller = firstLine.replace(LEADING_FILLER_REGEX, "").trim()
            .ifEmpty { firstLine }

        val result = if (withoutFiller.length <= maxChars) {
            withoutFiller
        } else {
            val words = withoutFiller.split(" ")
            val kept = mutableListOf<String>()
            var currentLen = 0
            for (word in words) {
                val cleanWord = word.trimEnd(',', ';', ':', '-', '–', '—')
                if (cleanWord.isEmpty()) continue
                val addLen = if (kept.isEmpty()) cleanWord.length else cleanWord.length + 1
                if (currentLen + addLen <= maxChars) {
                    kept.add(cleanWord)
                    currentLen += addLen
                } else {
                    break
                }
            }
            while (kept.size > 1 && TRAILING_CONNECTORS.contains(kept.last().lowercase(Locale.ROOT))) {
                kept.removeAt(kept.lastIndex)
            }
            if (kept.isEmpty()) {
                withoutFiller.take(maxChars).trimEnd()
            } else {
                kept.joinToString(" ")
            }
        }

        val cleaned = result
            .trimEnd('.', ',', ';', ':', '!', '?', '-', '–', '—', '…')
            .trim()
        if (cleaned.isEmpty()) return fallback

        return cleaned.replaceFirstChar { ch ->
            if (ch.isLowerCase()) ch.titlecase(Locale.getDefault()) else ch.toString()
        }
    }
}
