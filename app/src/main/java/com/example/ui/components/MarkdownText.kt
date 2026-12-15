package com.example.ui.components

import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.WindSurfaceWhite

private sealed interface MarkdownBlock {
    data class Heading(val level: Int, val content: String) : MarkdownBlock
    data class Paragraph(val content: String) : MarkdownBlock
    data class BulletItem(val content: String, val indentLevel: Int = 0) : MarkdownBlock
    data class NumberedItem(val number: String, val content: String) : MarkdownBlock
    data class BlockQuote(val content: String) : MarkdownBlock
    data class CodeBlock(val language: String, val code: String) : MarkdownBlock
    data object Divider : MarkdownBlock
}

/**
 * Clean native Compose Markdown renderer for Windface chat bubbles.
 * Supports headings (#..######), bold (**), italic (*), bold-italic (***),
 * nested inline emphasis, clickable markdown & bare URLs, inline code,
 * fenced code blocks, bullet/numbered lists with hanging indents, blockquotes,
 * and horizontal rules (---).
 */
@Composable
fun WindfaceMarkdownText(
    markdown: String,
    textColor: Color = Color(0xFF111113),
    linkColor: Color = Color(0xFFD6005E),
    dividerColor: Color = Color(0xFFDDDDE4),
    codeBgColor: Color = Color(0xFFE6E6EC),
    modifier: Modifier = Modifier
) {
    val blocks = remember(markdown) { parseMarkdownBlocks(markdown) }

    Column(
        modifier = modifier,
        verticalArrangement = Arrangement.spacedBy(7.dp)
    ) {
        blocks.forEachIndexed { index, block ->
            when (block) {
                is MarkdownBlock.Heading -> {
                    val fontSize = when (block.level) {
                        1 -> 19.sp
                        2 -> 17.5.sp
                        3 -> 16.5.sp
                        else -> 15.8.sp
                    }
                    val lineHeight = when (block.level) {
                        1 -> 25.sp
                        2 -> 23.sp
                        else -> 22.sp
                    }
                    val annotated = remember(block.content, linkColor, codeBgColor) {
                        buildInlineMarkdown(
                            text = block.content,
                            linkColor = linkColor,
                            codeBgColor = codeBgColor,
                            baseBold = true
                        )
                    }
                    Text(
                        text = annotated,
                        style = MaterialTheme.typography.titleMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = fontSize,
                            lineHeight = lineHeight,
                            fontWeight = FontWeight.Bold,
                            letterSpacing = (-0.25).sp
                        ),
                        color = textColor,
                        modifier = Modifier.padding(top = if (index > 0) 4.dp else 0.dp)
                    )
                }

                is MarkdownBlock.Divider -> {
                    HorizontalDivider(
                        modifier = Modifier.padding(vertical = 4.dp),
                        thickness = 1.dp,
                        color = dividerColor
                    )
                }

                is MarkdownBlock.BulletItem -> {
                    val annotated = remember(block.content, linkColor, codeBgColor) {
                        buildInlineMarkdown(
                            text = block.content,
                            linkColor = linkColor,
                            codeBgColor = codeBgColor
                        )
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = (4 + block.indentLevel * 14).dp),
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(9.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .padding(top = 8.5.dp)
                                .size(5.dp)
                                .clip(CircleShape)
                                .background(Color(0xFF52525B))
                        )
                        Text(
                            text = annotated,
                            style = MaterialTheme.typography.bodyLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.2.sp,
                                lineHeight = 22.sp,
                                fontWeight = FontWeight.Normal
                            ),
                            color = textColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.NumberedItem -> {
                    val annotated = remember(block.content, linkColor, codeBgColor) {
                        buildInlineMarkdown(
                            text = block.content,
                            linkColor = linkColor,
                            codeBgColor = codeBgColor
                        )
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 2.dp),
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(7.dp)
                    ) {
                        Text(
                            text = "${block.number}.",
                            style = MaterialTheme.typography.bodyLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.sp,
                                lineHeight = 22.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF52525B)
                        )
                        Text(
                            text = annotated,
                            style = MaterialTheme.typography.bodyLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.2.sp,
                                lineHeight = 22.sp,
                                fontWeight = FontWeight.Normal
                            ),
                            color = textColor,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.BlockQuote -> {
                    val annotated = remember(block.content, linkColor, codeBgColor) {
                        buildInlineMarkdown(
                            text = block.content,
                            linkColor = linkColor,
                            codeBgColor = codeBgColor,
                            baseItalic = true
                        )
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(IntrinsicSize.Min)
                            .padding(vertical = 2.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .width(3.dp)
                                .fillMaxHeight()
                                .clip(CircleShape)
                                .background(Color(0xFFCBCBD4))
                        )
                        Text(
                            text = annotated,
                            style = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 14.5.sp,
                                lineHeight = 21.sp,
                                fontStyle = FontStyle.Italic
                            ),
                            color = Color(0xFF3F3F46),
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                is MarkdownBlock.CodeBlock -> {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = WindSurfaceWhite
                    ) {
                        Column(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            if (block.language.isNotBlank()) {
                                Text(
                                    text = block.language.uppercase(),
                                    style = MaterialTheme.typography.labelSmall.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        letterSpacing = 0.8.sp
                                    ),
                                    color = Color(0xFF8A8A94)
                                )
                            }
                            Text(
                                text = block.code,
                                style = MaterialTheme.typography.bodySmall.copy(
                                    fontFamily = JetBrainsMonoFamily,
                                    fontSize = 12.8.sp,
                                    lineHeight = 18.sp
                                ),
                                color = Color(0xFF18181B)
                            )
                        }
                    }
                }

                is MarkdownBlock.Paragraph -> {
                    val annotated = remember(block.content, linkColor, codeBgColor) {
                        buildInlineMarkdown(
                            text = block.content,
                            linkColor = linkColor,
                            codeBgColor = codeBgColor
                        )
                    }
                    Text(
                        text = annotated,
                        style = MaterialTheme.typography.bodyLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 15.2.sp,
                            lineHeight = 22.sp,
                            fontWeight = FontWeight.Normal
                        ),
                        color = textColor
                    )
                }
            }
        }
    }
}

private val HEADING_REGEX = Regex("""^(#{1,6})\s+(.+)$""")
private val DIVIDER_REGEX = Regex("""^(\s*[-*_]\s*){3,}$""")
private val BULLET_REGEX = Regex("""^(\s*)[*\-•]\s+(.+)$""")
private val NUMBERED_REGEX = Regex("""^\s*(\d+)[.)]\s+(.+)$""")
private val BLOCKQUOTE_REGEX = Regex("""^\s*>\s?(.*)$""")

private fun parseMarkdownBlocks(markdown: String): List<MarkdownBlock> {
    val lines = markdown.replace("\r\n", "\n").split("\n")
    val blocks = mutableListOf<MarkdownBlock>()
    val paragraphBuffer = mutableListOf<String>()

    fun flushParagraph() {
        if (paragraphBuffer.isNotEmpty()) {
            blocks.add(MarkdownBlock.Paragraph(paragraphBuffer.joinToString("\n")))
            paragraphBuffer.clear()
        }
    }

    var idx = 0
    while (idx < lines.size) {
        val rawLine = lines[idx]
        val trimmed = rawLine.trim()

        if (trimmed.isEmpty()) {
            flushParagraph()
            idx++
            continue
        }

        // Fenced code block ```
        if (trimmed.startsWith("```")) {
            flushParagraph()
            val lang = trimmed.removePrefix("```").trim()
            val codeLines = mutableListOf<String>()
            idx++
            while (idx < lines.size && !lines[idx].trim().startsWith("```")) {
                codeLines.add(lines[idx])
                idx++
            }
            if (idx < lines.size) idx++ // skip closing fence
            blocks.add(MarkdownBlock.CodeBlock(lang, codeLines.joinToString("\n")))
            continue
        }

        // Horizontal divider --- / *** / ___
        if (DIVIDER_REGEX.matches(trimmed)) {
            flushParagraph()
            blocks.add(MarkdownBlock.Divider)
            idx++
            continue
        }

        // Heading # .. ######
        val headingMatch = HEADING_REGEX.matchEntire(trimmed)
        if (headingMatch != null) {
            flushParagraph()
            val level = headingMatch.groupValues[1].length
            val headingContent = headingMatch.groupValues[2].trim()
            blocks.add(MarkdownBlock.Heading(level = level, content = headingContent))
            idx++
            continue
        }

        // Bullet item (*, -, •) — carefully exclude italic lines starting with *text* (no space after *)
        val bulletMatch = BULLET_REGEX.matchEntire(rawLine)
        if (bulletMatch != null) {
            flushParagraph()
            val indentSpaces = bulletMatch.groupValues[1].length
            val itemContent = bulletMatch.groupValues[2].trim()
            blocks.add(MarkdownBlock.BulletItem(content = itemContent, indentLevel = (indentSpaces / 2).coerceAtMost(2)))
            idx++
            continue
        }

        // Numbered list item (1. / 2))
        val numberedMatch = NUMBERED_REGEX.matchEntire(rawLine)
        if (numberedMatch != null) {
            flushParagraph()
            blocks.add(
                MarkdownBlock.NumberedItem(
                    number = numberedMatch.groupValues[1],
                    content = numberedMatch.groupValues[2].trim()
                )
            )
            idx++
            continue
        }

        // Blockquote (> ...)
        val quoteMatch = BLOCKQUOTE_REGEX.matchEntire(rawLine)
        if (quoteMatch != null) {
            flushParagraph()
            val quoteLines = mutableListOf(quoteMatch.groupValues[1].trim())
            idx++
            while (idx < lines.size) {
                val nextQ = BLOCKQUOTE_REGEX.matchEntire(lines[idx]) ?: break
                quoteLines.add(nextQ.groupValues[1].trim())
                idx++
            }
            blocks.add(MarkdownBlock.BlockQuote(quoteLines.joinToString("\n")))
            continue
        }

        paragraphBuffer.add(rawLine.trimEnd())
        idx++
    }

    flushParagraph()
    return blocks
}

private fun buildInlineMarkdown(
    text: String,
    linkColor: Color,
    codeBgColor: Color,
    baseBold: Boolean = false,
    baseItalic: Boolean = false
): AnnotatedString = buildAnnotatedString {
    appendInlineMarkdown(
        text = text,
        linkColor = linkColor,
        codeBgColor = codeBgColor,
        baseBold = baseBold,
        baseItalic = baseItalic
    )
}

private fun AnnotatedString.Builder.appendInlineMarkdown(
    text: String,
    linkColor: Color,
    codeBgColor: Color,
    baseBold: Boolean = false,
    baseItalic: Boolean = false
) {
    var i = 0
    val n = text.length

    while (i < n) {
        // 1. Escaped markdown character
        if (text[i] == '\\' && i + 1 < n) {
            append(text[i + 1])
            i += 2
            continue
        }

        // 2. Markdown link: [label](url)
        if (text[i] == '[') {
            val linkEnd = parseMarkdownLink(text, i)
            if (linkEnd != null) {
                val (label, url, nextIndex) = linkEnd
                pushLink(
                    LinkAnnotation.Url(
                        url = url,
                        styles = TextLinkStyles(
                            style = SpanStyle(
                                color = linkColor,
                                fontWeight = if (baseBold) FontWeight.Bold else FontWeight.SemiBold,
                                textDecoration = TextDecoration.Underline
                            )
                        )
                    )
                )
                appendInlineMarkdown(
                    text = label,
                    linkColor = linkColor,
                    codeBgColor = codeBgColor,
                    baseBold = baseBold,
                    baseItalic = baseItalic
                )
                pop()
                i = nextIndex
                continue
            }
        }

        // 3. Inline code: `code`
        if (text[i] == '`') {
            val closeIdx = text.indexOf('`', startIndex = i + 1)
            if (closeIdx > i + 1) {
                val codeText = text.substring(i + 1, closeIdx)
                pushStyle(
                    SpanStyle(
                        fontFamily = JetBrainsMonoFamily,
                        fontSize = 13.4.sp,
                        background = codeBgColor,
                        color = Color(0xFF18181B)
                    )
                )
                append(" $codeText ")
                pop()
                i = closeIdx + 1
                continue
            }
        }

        // 4. Bold + Italic: ***text***
        if (text.startsWith("***", i)) {
            val closeIdx = text.indexOf("***", startIndex = i + 3)
            if (closeIdx > i + 3) {
                val inner = text.substring(i + 3, closeIdx)
                pushStyle(SpanStyle(fontWeight = FontWeight.Bold, fontStyle = FontStyle.Italic))
                appendInlineMarkdown(inner, linkColor, codeBgColor, baseBold = true, baseItalic = true)
                pop()
                i = closeIdx + 3
                continue
            }
        }

        // 5. Bold: **text** or __text__
        if (text.startsWith("**", i) || text.startsWith("__", i)) {
            val delim = text.substring(i, i + 2)
            val closeIdx = text.indexOf(delim, startIndex = i + 2)
            if (closeIdx > i + 2) {
                val inner = text.substring(i + 2, closeIdx)
                pushStyle(SpanStyle(fontWeight = FontWeight.Bold))
                appendInlineMarkdown(inner, linkColor, codeBgColor, baseBold = true, baseItalic = baseItalic)
                pop()
                i = closeIdx + 2
                continue
            }
        }

        // 6. Strikethrough: ~~text~~
        if (text.startsWith("~~", i)) {
            val closeIdx = text.indexOf("~~", startIndex = i + 2)
            if (closeIdx > i + 2) {
                val inner = text.substring(i + 2, closeIdx)
                pushStyle(SpanStyle(textDecoration = TextDecoration.LineThrough))
                appendInlineMarkdown(inner, linkColor, codeBgColor, baseBold = baseBold, baseItalic = baseItalic)
                pop()
                i = closeIdx + 2
                continue
            }
        }

        // 7. Italic: *text* (supports nested **bold** inside *...*)
        if (text[i] == '*' && (i + 1 < n) && !text[i + 1].isWhitespace()) {
            val closeIdx = findClosingSingleAsterisk(text, i + 1)
            if (closeIdx > i + 1) {
                val inner = text.substring(i + 1, closeIdx)
                pushStyle(SpanStyle(fontStyle = FontStyle.Italic))
                appendInlineMarkdown(inner, linkColor, codeBgColor, baseBold = baseBold, baseItalic = true)
                pop()
                i = closeIdx + 1
                continue
            }
        }

        // 8. Bare URL: https://... or http://...
        if (text.startsWith("https://", i) || text.startsWith("http://", i)) {
            var end = i
            while (end < n && !text[end].isWhitespace()) {
                end++
            }
            // Trim trailing punctuation not part of URL
            while (end > i && text[end - 1] in charArrayOf('.', ',', ';', ')', ']', '!')) {
                end--
            }
            val rawUrl = text.substring(i, end)
            val displayUrl = formatCompactUrl(rawUrl)
            pushLink(
                LinkAnnotation.Url(
                    url = rawUrl,
                    styles = TextLinkStyles(
                        style = SpanStyle(
                            color = linkColor,
                            fontWeight = FontWeight.Medium,
                            textDecoration = TextDecoration.Underline
                        )
                    )
                )
            )
            append(displayUrl)
            pop()
            i = end
            continue
        }

        append(text[i])
        i++
    }
}

private data class ParsedLink(val label: String, val url: String, val nextIndex: Int)

private fun parseMarkdownLink(text: String, startIndex: Int): ParsedLink? {
    var bracketDepth = 0
    var closeBracket = -1
    for (idx in startIndex until text.length) {
        when (text[idx]) {
            '[' -> bracketDepth++
            ']' -> {
                bracketDepth--
                if (bracketDepth == 0) {
                    closeBracket = idx
                    break
                }
            }
        }
    }
    if (closeBracket == -1 || closeBracket + 1 >= text.length || text[closeBracket + 1] != '(') {
        return null
    }
    var parenDepth = 0
    var closeParen = -1
    for (idx in (closeBracket + 1) until text.length) {
        when (text[idx]) {
            '(' -> parenDepth++
            ')' -> {
                parenDepth--
                if (parenDepth == 0) {
                    closeParen = idx
                    break
                }
            }
        }
    }
    if (closeParen == -1) return null
    val label = text.substring(startIndex + 1, closeBracket)
    val url = text.substring(closeBracket + 2, closeParen).trim()
    if (url.isBlank()) return null
    return ParsedLink(label, url, closeParen + 1)
}

/**
 * Finds a closing single `*` while cleanly skipping over nested `**...**` bold spans.
 */
private fun findClosingSingleAsterisk(text: String, startIndex: Int): Int {
    var idx = startIndex
    val n = text.length
    while (idx < n) {
        if (text[idx] == '\\' && idx + 1 < n) {
            idx += 2
            continue
        }
        if (text.startsWith("**", idx)) {
            idx += 2
            continue
        }
        if (text[idx] == '*' && !text[idx - 1].isWhitespace()) {
            return idx
        }
        idx++
    }
    return -1
}

/**
 * Formats long URLs (especially e-commerce links with huge tracking query params)
 * into clean, readable single-line labels like "flipkart.com/samsung-galaxy-m17-5g".
 */
fun formatCompactUrl(rawUrl: String): String {
    val trimmed = rawUrl.trim()
    val parsed = runCatching { Uri.parse(trimmed) }.getOrNull()
    val host = parsed?.host?.removePrefix("www.")?.takeIf { it.isNotBlank() }
        ?: return if (trimmed.length > 48) trimmed.take(45) + "…" else trimmed
    val pathSegments = parsed.pathSegments?.filter { it.isNotBlank() }.orEmpty()
    if (pathSegments.isEmpty()) return host
    val firstReadable = pathSegments.firstOrNull { seg ->
        seg.length > 2 && !seg.equals("p", ignoreCase = true)
    } ?: pathSegments.first()
    val cleanedSegment = firstReadable.take(28).trimEnd('-', '_')
    val suffix = if (firstReadable.length > 28 || pathSegments.size > 1) "…" else ""
    return "$host/$cleanedSegment$suffix"
}
