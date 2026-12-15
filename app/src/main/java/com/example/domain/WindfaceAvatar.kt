package com.example.domain

import android.content.Context
import androidx.annotation.DrawableRes
import androidx.compose.ui.graphics.Color
import com.example.R
import com.example.data.local.WindfaceJson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable

data class WindfaceAvatarPreset(
    val id: String,
    val defaultName: String,
    val tagline: String,
    val swatchColor: Color,
    val stageTintTop: Color,
    val stageBorderTint: Color,
    val bubbleTint: Color,
    val accentSoft: Color,
    val accentColor: Color,
    @DrawableRes val drawableRes: Int
)

@Serializable
data class ChatAvatarSelection(
    val avatarId: String,
    val customName: String
)

object WindfaceAvatarCatalog {
    val presets: List<WindfaceAvatarPreset> = listOf(
        WindfaceAvatarPreset(
            id = "rose",
            defaultName = "Rose",
            tagline = "Everyday companion",
            swatchColor = Color(0xFFFF7EB6),
            stageTintTop = Color(0xFFFFF1F7),
            stageBorderTint = Color(0xFFFAD3E5),
            bubbleTint = Color(0xFFFAD8EC),
            accentSoft = Color(0xFFFDE6F2),
            accentColor = Color(0xFFE60067),
            drawableRes = R.drawable.avatar_windface_rose
        ),
        WindfaceAvatarPreset(
            id = "sunny",
            defaultName = "Sunny",
            tagline = "Morning reorders",
            swatchColor = Color(0xFFFFC728),
            stageTintTop = Color(0xFFFFFBE6),
            stageBorderTint = Color(0xFFF6E6AE),
            bubbleTint = Color(0xFFFEF3C7),
            accentSoft = Color(0xFFFEF7DA),
            accentColor = Color(0xFFD97706),
            drawableRes = R.drawable.avatar_windface_sunny
        ),
        WindfaceAvatarPreset(
            id = "tangerine",
            defaultName = "Tangerine",
            tagline = "Dinner cravings",
            swatchColor = Color(0xFFFF7724),
            stageTintTop = Color(0xFFFFF3E9),
            stageBorderTint = Color(0xFFF7D6BF),
            bubbleTint = Color(0xFFFFE5D0),
            accentSoft = Color(0xFFFFEFE2),
            accentColor = Color(0xFFEA580C),
            drawableRes = R.drawable.avatar_windface_tangerine
        ),
        WindfaceAvatarPreset(
            id = "sky",
            defaultName = "Sky",
            tagline = "Travel plans",
            swatchColor = Color(0xFF42B4FF),
            stageTintTop = Color(0xFFECF8FF),
            stageBorderTint = Color(0xFFC5E6FA),
            bubbleTint = Color(0xFFDCF2FF),
            accentSoft = Color(0xFFE8F6FF),
            accentColor = Color(0xFF0284C7),
            drawableRes = R.drawable.avatar_windface_sky
        ),
        WindfaceAvatarPreset(
            id = "violet",
            defaultName = "Violet",
            tagline = "Smart nudges",
            swatchColor = Color(0xFFB06CFF),
            stageTintTop = Color(0xFFF6F0FF),
            stageBorderTint = Color(0xFFE0CEFA),
            bubbleTint = Color(0xFFEDE0FF),
            accentSoft = Color(0xFFF3EBFF),
            accentColor = Color(0xFF7C3AED),
            drawableRes = R.drawable.avatar_windface_violet
        ),
        WindfaceAvatarPreset(
            id = "lemon",
            defaultName = "Lemon",
            tagline = "Quick bill pay",
            swatchColor = Color(0xFFD2EB5E),
            stageTintTop = Color(0xFFF9FDE8),
            stageBorderTint = Color(0xFFE3EFB1),
            bubbleTint = Color(0xFFEEF7C8),
            accentSoft = Color(0xFFF3FADA),
            accentColor = Color(0xFF65A30D),
            drawableRes = R.drawable.avatar_windface_lemon
        ),
        WindfaceAvatarPreset(
            id = "mint",
            defaultName = "Mint",
            tagline = "Calm checkouts",
            swatchColor = Color(0xFF66E6EF),
            stageTintTop = Color(0xFFEBFEFF),
            stageBorderTint = Color(0xFFC0F0F5),
            bubbleTint = Color(0xFFD7F9FC),
            accentSoft = Color(0xFFE4FBFE),
            accentColor = Color(0xFF0891B2),
            drawableRes = R.drawable.avatar_windface_mint
        ),
        WindfaceAvatarPreset(
            id = "matcha",
            defaultName = "Matcha",
            tagline = "Daily essentials",
            swatchColor = Color(0xFF49E264),
            stageTintTop = Color(0xFFECFFF0),
            stageBorderTint = Color(0xFFC0F2C9),
            bubbleTint = Color(0xFFDDF9E3),
            accentSoft = Color(0xFFE8FCEE),
            accentColor = Color(0xFF16A34A),
            drawableRes = R.drawable.avatar_windface_matcha
        ),
        WindfaceAvatarPreset(
            id = "peach",
            defaultName = "Peach",
            tagline = "Weekend plans",
            swatchColor = Color(0xFFF49489),
            stageTintTop = Color(0xFFFFF2F0),
            stageBorderTint = Color(0xFFF6D2CD),
            bubbleTint = Color(0xFFFCE2DE),
            accentSoft = Color(0xFFFDECE9),
            accentColor = Color(0xFFE1564A),
            drawableRes = R.drawable.avatar_windface_peach
        )
    )

    fun byId(id: String?): WindfaceAvatarPreset? =
        presets.firstOrNull { it.id.equals(id, ignoreCase = true) }

    fun presetFor(selection: ChatAvatarSelection?): WindfaceAvatarPreset =
        byId(selection?.avatarId) ?: presets.first()

    fun indexOf(id: String?): Int =
        presets.indexOfFirst { it.id.equals(id, ignoreCase = true) }.takeIf { it >= 0 } ?: 0
}

/**
 * Lightweight local store for per-chat Windface plush avatars & custom names.
 */
class ChatAvatarStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(
        "windface_chat_avatars",
        Context.MODE_PRIVATE
    )

    private val _avatarsByChatId = MutableStateFlow(loadAll())
    val avatarsByChatId: StateFlow<Map<Long, ChatAvatarSelection>> = _avatarsByChatId.asStateFlow()

    private fun loadAll(): Map<Long, ChatAvatarSelection> {
        val raw = prefs.getString(KEY_AVATARS_JSON, null) ?: return emptyMap()
        return runCatching {
            val stringMap = WindfaceJson.decodeFromString<Map<String, ChatAvatarSelection>>(raw)
            stringMap.mapNotNull { (k, v) ->
                k.toLongOrNull()?.let { it to v }
            }.toMap()
        }.getOrDefault(emptyMap())
    }

    fun getSelectionForChat(chatId: Long?): ChatAvatarSelection? {
        val map = _avatarsByChatId.value
        if (chatId != null && map.containsKey(chatId)) {
            return map[chatId]
        }
        return map[DEFAULT_GLOBAL_KEY]
    }

    fun saveAvatar(chatId: Long?, avatarId: String, customName: String) {
        val preset = WindfaceAvatarCatalog.byId(avatarId) ?: WindfaceAvatarCatalog.presets.first()
        val cleanName = customName.trim().ifBlank { preset.defaultName }.take(28)
        val selection = ChatAvatarSelection(avatarId = preset.id, customName = cleanName)

        val updated = _avatarsByChatId.value.toMutableMap()
        val targetKey = chatId ?: DEFAULT_GLOBAL_KEY
        updated[targetKey] = selection
        // Also remember latest chosen avatar as fallback for brand-new chats
        if (!updated.containsKey(DEFAULT_GLOBAL_KEY)) {
            updated[DEFAULT_GLOBAL_KEY] = selection
        }
        persist(updated)
    }

    fun resetAvatarForChat(chatId: Long?) {
        val updated = _avatarsByChatId.value.toMutableMap()
        if (chatId != null) {
            updated.remove(chatId)
        }
        updated.remove(DEFAULT_GLOBAL_KEY)
        persist(updated)
    }

    private fun persist(map: Map<Long, ChatAvatarSelection>) {
        _avatarsByChatId.value = map
        val stringMap = map.mapKeys { it.key.toString() }
        val encoded = WindfaceJson.encodeToString(stringMap)
        prefs.edit().putString(KEY_AVATARS_JSON, encoded).apply()
    }

    companion object {
        private const val KEY_AVATARS_JSON = "avatars_map_v1"
        private const val DEFAULT_GLOBAL_KEY = -1L
    }
}
