package com.example.ui.components

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

/**
 * Custom pixel-accurate vector icons matching the Windface reference UI (`image_93203315.png`)
 * so every bar shares a unified, high-craft visual style.
 */
object WindfaceIcons {

    val HamburgerMenu: ImageVector by lazy {
        ImageVector.Builder(
            name = "HamburgerMenu",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.1f,
                strokeLineCap = StrokeCap.Round
            ) {
                moveTo(5f, 7f)
                lineTo(19f, 7f)
                moveTo(5f, 12f)
                lineTo(19f, 12f)
                moveTo(5f, 17f)
                lineTo(19f, 17f)
            }
        }.build()
    }

    val PhoneSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "PhoneSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(6.62f, 10.79f)
                curveTo(8.06f, 13.62f, 10.38f, 15.94f, 13.21f, 17.38f)
                lineTo(15.41f, 15.18f)
                curveTo(15.69f, 14.9f, 16.08f, 14.82f, 16.43f, 14.93f)
                curveTo(17.55f, 15.3f, 18.75f, 15.5f, 20f, 15.5f)
                curveTo(20.55f, 15.5f, 21f, 15.95f, 21f, 16.5f)
                verticalLineTo(20f)
                curveTo(21f, 20.55f, 20.55f, 21f, 20f, 21f)
                curveTo(10.61f, 21f, 3f, 13.39f, 3f, 4f)
                curveTo(3f, 3.45f, 3.45f, 3f, 4f, 3f)
                horizontalLineTo(7.5f)
                curveTo(8.05f, 3f, 8.5f, 3.45f, 8.5f, 4f)
                curveTo(8.5f, 5.25f, 8.7f, 6.45f, 9.07f, 7.57f)
                curveTo(9.18f, 7.92f, 9.1f, 8.31f, 8.82f, 8.59f)
                lineTo(6.62f, 10.79f)
                close()
            }
        }.build()
    }

    val GiftSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "GiftSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val fill = SolidColor(Color.Black)
            // Left and right ribbon loops + top lid bar + split bottom halves
            path(
                fill = fill,
                pathFillType = PathFillType.EvenOdd
            ) {
                // Top lid with ribbon loops integrated via clean cutouts
                moveTo(20f, 8f)
                horizontalLineTo(17.18f)
                curveTo(17.7f, 7.29f, 18f, 6.43f, 18f, 5.5f)
                curveTo(18f, 3.57f, 16.43f, 2f, 14.5f, 2f)
                curveTo(13.26f, 2f, 12.19f, 2.64f, 12f, 3.63f)
                curveTo(11.81f, 2.64f, 10.74f, 2f, 9.5f, 2f)
                curveTo(7.57f, 2f, 6f, 3.57f, 6f, 5.5f)
                curveTo(6f, 6.43f, 6.3f, 7.29f, 6.82f, 8f)
                horizontalLineTo(4f)
                curveTo(3.45f, 8f, 3f, 8.45f, 3f, 9f)
                verticalLineTo(11.5f)
                curveTo(3f, 11.78f, 3.22f, 12f, 3.5f, 12f)
                horizontalLineTo(11.2f)
                verticalLineTo(8f)
                horizontalLineTo(12.8f)
                verticalLineTo(12f)
                horizontalLineTo(20.5f)
                curveTo(20.78f, 12f, 21f, 11.78f, 21f, 11.5f)
                verticalLineTo(9f)
                curveTo(21f, 8.45f, 20.55f, 8f, 20f, 8f)
                close()
                // Left loop inner hole
                moveTo(9.5f, 4f)
                curveTo(10.33f, 4f, 11f, 4.67f, 11f, 5.5f)
                verticalLineTo(7.5f)
                horizontalLineTo(9.5f)
                curveTo(8.67f, 7.5f, 8f, 6.83f, 8f, 6f)
                curveTo(8f, 4.9f, 8.67f, 4f, 9.5f, 4f)
                close()
                // Right loop inner hole
                moveTo(14.5f, 4f)
                curveTo(15.33f, 4f, 16f, 4.9f, 16f, 6f)
                curveTo(16f, 6.83f, 15.33f, 7.5f, 14.5f, 7.5f)
                horizontalLineTo(13f)
                verticalLineTo(5.5f)
                curveTo(13f, 4.67f, 13.67f, 4f, 14.5f, 4f)
                close()
                // Bottom-left box
                moveTo(4f, 13.5f)
                verticalLineTo(19.5f)
                curveTo(4f, 20.33f, 4.67f, 21f, 5.5f, 21f)
                horizontalLineTo(11.2f)
                verticalLineTo(13.5f)
                horizontalLineTo(4f)
                close()
                // Bottom-right box
                moveTo(12.8f, 13.5f)
                verticalLineTo(21f)
                horizontalLineTo(18.5f)
                curveTo(19.33f, 21f, 20f, 20.33f, 20f, 19.5f)
                verticalLineTo(13.5f)
                horizontalLineTo(12.8f)
                close()
            }
        }.build()
    }

    val ChatBubbleOvalSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "ChatBubbleOvalSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(12f, 3.5f)
                curveTo(6.75f, 3.5f, 2.5f, 7.08f, 2.5f, 11.5f)
                curveTo(2.5f, 13.28f, 3.19f, 14.92f, 4.35f, 16.25f)
                lineTo(3.15f, 19.8f)
                curveTo(2.97f, 20.34f, 3.49f, 20.83f, 4.02f, 20.62f)
                lineTo(7.85f, 19.12f)
                curveTo(9.13f, 19.37f, 10.53f, 19.5f, 12f, 19.5f)
                curveTo(17.25f, 19.5f, 21.5f, 15.92f, 21.5f, 11.5f)
                curveTo(21.5f, 7.08f, 17.25f, 3.5f, 12f, 3.5f)
                close()
            }
        }.build()
    }

    val PuzzlePieceSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "PuzzlePieceSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(12.2f, 2.8f)
                curveTo(10.8f, 2.8f, 9.7f, 3.9f, 9.7f, 5.2f)
                curveTo(9.7f, 5.75f, 9.9f, 6.25f, 10.2f, 6.6f)
                horizontalLineTo(6.4f)
                curveTo(5.4f, 6.6f, 4.6f, 7.4f, 4.6f, 8.4f)
                verticalLineTo(11.8f)
                curveTo(4.95f, 11.55f, 5.4f, 11.4f, 5.9f, 11.4f)
                curveTo(7.15f, 11.4f, 8.2f, 12.45f, 8.2f, 13.7f)
                curveTo(8.2f, 14.95f, 7.15f, 16f, 5.9f, 16f)
                curveTo(5.4f, 16f, 4.95f, 15.85f, 4.6f, 15.6f)
                verticalLineTo(19.2f)
                curveTo(4.6f, 20.2f, 5.4f, 21f, 6.4f, 21f)
                horizontalLineTo(10.1f)
                curveTo(9.85f, 20.6f, 9.7f, 20.15f, 9.7f, 19.65f)
                curveTo(9.7f, 18.4f, 10.75f, 17.35f, 12f, 17.35f)
                curveTo(13.25f, 17.35f, 14.3f, 18.4f, 14.3f, 19.65f)
                curveTo(14.3f, 20.15f, 14.15f, 20.6f, 13.9f, 21f)
                horizontalLineTo(17.6f)
                curveTo(18.6f, 21f, 19.4f, 20.2f, 19.4f, 19.2f)
                verticalLineTo(15.6f)
                curveTo(19.75f, 15.85f, 20.15f, 16f, 20.6f, 16f)
                curveTo(21.85f, 16f, 22.8f, 14.95f, 22.8f, 13.7f)
                curveTo(22.8f, 12.45f, 21.85f, 11.4f, 20.6f, 11.4f)
                curveTo(20.15f, 11.4f, 19.75f, 11.55f, 19.4f, 11.8f)
                verticalLineTo(8.4f)
                curveTo(19.4f, 7.4f, 18.6f, 6.6f, 17.6f, 6.6f)
                horizontalLineTo(14.2f)
                curveTo(14.5f, 6.25f, 14.7f, 5.75f, 14.7f, 5.2f)
                curveTo(14.7f, 3.9f, 13.6f, 2.8f, 12.2f, 2.8f)
                close()
            }
        }.build()
    }

    val ClockOutline: ImageVector by lazy {
        ImageVector.Builder(
            name = "ClockOutline",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                // Circle center (12, 12), radius 9
                moveTo(12f, 3f)
                curveTo(16.97f, 3f, 21f, 7.03f, 21f, 12f)
                curveTo(21f, 16.97f, 16.97f, 21f, 12f, 21f)
                curveTo(7.03f, 21f, 3f, 16.97f, 3f, 12f)
                curveTo(3f, 7.03f, 7.03f, 3f, 12f, 3f)
                close()
                // Hands matching the mockup (~11:20 look)
                moveTo(11.3f, 7.2f)
                lineTo(11.8f, 12.2f)
                lineTo(15.6f, 14.6f)
            }
        }.build()
    }

    val PadlockSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "PadlockSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                fill = SolidColor(Color.Black),
                pathFillType = PathFillType.EvenOdd
            ) {
                // Rounded padlock body + thick U shackle with NO keyhole inside body
                moveTo(7.5f, 10f)
                verticalLineTo(7.5f)
                curveTo(7.5f, 5.01f, 9.51f, 3f, 12f, 3f)
                curveTo(14.49f, 3f, 16.5f, 5.01f, 16.5f, 7.5f)
                verticalLineTo(10f)
                horizontalLineTo(17.5f)
                curveTo(18.6f, 10f, 19.5f, 10.9f, 19.5f, 12f)
                verticalLineTo(19f)
                curveTo(19.5f, 20.1f, 18.6f, 21f, 17.5f, 21f)
                horizontalLineTo(6.5f)
                curveTo(5.4f, 21f, 4.5f, 20.1f, 4.5f, 19f)
                verticalLineTo(12f)
                curveTo(4.5f, 10.9f, 5.4f, 10f, 6.5f, 10f)
                horizontalLineTo(7.5f)
                close()
                // Shackle cutout
                moveTo(9.5f, 7.5f)
                verticalLineTo(10f)
                horizontalLineTo(14.5f)
                verticalLineTo(7.5f)
                curveTo(14.5f, 6.12f, 13.38f, 5f, 12f, 5f)
                curveTo(10.62f, 5f, 9.5f, 6.12f, 9.5f, 7.5f)
                close()
            }
        }.build()
    }

    val PlusThin: ImageVector by lazy {
        ImageVector.Builder(
            name = "PlusThin",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round
            ) {
                moveTo(12f, 5f)
                lineTo(12f, 19f)
                moveTo(5f, 12f)
                lineTo(19f, 12f)
            }
        }.build()
    }

    val MicSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "MicSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(12f, 14f)
                curveTo(13.66f, 14f, 15f, 12.66f, 15f, 11f)
                verticalLineTo(5f)
                curveTo(15f, 3.34f, 13.66f, 2f, 12f, 2f)
                curveTo(10.34f, 2f, 9f, 3.34f, 9f, 5f)
                verticalLineTo(11f)
                curveTo(9f, 12.66f, 10.34f, 14f, 12f, 14f)
                close()
                moveTo(17.3f, 11f)
                curveTo(17.3f, 14f, 14.76f, 16.1f, 12f, 16.1f)
                curveTo(9.24f, 16.1f, 6.7f, 14f, 6.7f, 11f)
                horizontalLineTo(5f)
                curveTo(5f, 14.41f, 7.72f, 17.23f, 11f, 17.72f)
                verticalLineTo(21f)
                horizontalLineTo(13f)
                verticalLineTo(17.72f)
                curveTo(16.28f, 17.23f, 19f, 14.41f, 19f, 11f)
                horizontalLineTo(17.3f)
                close()
            }
        }.build()
    }

    val NewChatCompose: ImageVector by lazy {
        ImageVector.Builder(
            name = "NewChatCompose",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.1f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 5.5f)
                verticalLineTo(18.5f)
                moveTo(5.5f, 12f)
                horizontalLineTo(18.5f)
            }
        }.build()
    }

    /**
     * Two-hemisphere symmetrical brain icon matching "Memory & data" in image_97867ba5.png.
     */
    val BrainSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "BrainSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val fill = SolidColor(Color.Black)
            path(fill = fill) {
                // Left hemisphere with organic lobes
                moveTo(11.1f, 4.2f)
                curveTo(11.1f, 3.2f, 10.2f, 2.5f, 9.1f, 2.5f)
                curveTo(7.8f, 2.5f, 6.7f, 3.3f, 6.4f, 4.5f)
                curveTo(4.8f, 4.8f, 3.6f, 6.2f, 3.6f, 7.9f)
                curveTo(3.6f, 8.7f, 3.9f, 9.4f, 4.3f, 10.0f)
                curveTo(3.5f, 10.7f, 3.0f, 11.7f, 3.0f, 12.9f)
                curveTo(3.0f, 14.6f, 4.1f, 16.0f, 5.6f, 16.5f)
                curveTo(5.5f, 17.0f, 5.5f, 17.4f, 5.5f, 17.8f)
                curveTo(5.5f, 19.8f, 7.1f, 21.3f, 9.0f, 21.3f)
                curveTo(10.2f, 21.3f, 11.1f, 20.5f, 11.1f, 19.3f)
                verticalLineTo(4.2f)
                close()
                // Right hemisphere with symmetrical lobes
                moveTo(12.9f, 4.2f)
                verticalLineTo(19.3f)
                curveTo(12.9f, 20.5f, 13.8f, 21.3f, 15.0f, 21.3f)
                curveTo(16.9f, 21.3f, 18.5f, 19.8f, 18.5f, 17.8f)
                curveTo(18.5f, 17.4f, 18.5f, 17.0f, 18.4f, 16.5f)
                curveTo(19.9f, 16.0f, 21.0f, 14.6f, 21.0f, 12.9f)
                curveTo(21.0f, 11.7f, 20.5f, 10.7f, 19.7f, 10.0f)
                curveTo(20.1f, 9.4f, 20.4f, 8.7f, 20.4f, 7.9f)
                curveTo(20.4f, 6.2f, 19.2f, 4.8f, 17.6f, 4.5f)
                curveTo(17.3f, 3.3f, 16.2f, 2.5f, 14.9f, 2.5f)
                curveTo(13.8f, 2.5f, 12.9f, 3.2f, 12.9f, 4.2f)
                close()
            }
        }.build()
    }

    /**
     * Tilted solid thumbtack / pushpin matching Pinned rows and the "Pin" action item in image_97867ba5.png.
     */
    val PushPinSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "PushPinSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(16.0f, 9.0f)
                verticalLineTo(4.0f)
                horizontalLineTo(17.0f)
                curveTo(17.55f, 4.0f, 18.0f, 3.55f, 18.0f, 3.0f)
                curveTo(18.0f, 2.45f, 17.55f, 2.0f, 17.0f, 2.0f)
                horizontalLineTo(7.0f)
                curveTo(6.45f, 2.0f, 6.0f, 2.45f, 6.0f, 3.0f)
                curveTo(6.0f, 3.55f, 6.45f, 4.0f, 7.0f, 4.0f)
                horizontalLineTo(8.0f)
                verticalLineTo(9.0f)
                curveTo(8.0f, 10.66f, 6.66f, 12.0f, 5.0f, 12.0f)
                verticalLineTo(14.0f)
                horizontalLineTo(10.97f)
                verticalLineTo(21.0f)
                lineTo(12.0f, 22.0f)
                lineTo(13.03f, 21.0f)
                verticalLineTo(14.0f)
                horizontalLineTo(19.0f)
                verticalLineTo(12.0f)
                curveTo(17.34f, 12.0f, 16.0f, 10.66f, 16.0f, 9.0f)
                close()
            }
        }.build()
    }

    /**
     * Clean Search stroke icon matching the top-right circle button weight in image_97867ba5.png.
     */
    val SearchStroke: ImageVector by lazy {
        ImageVector.Builder(
            name = "SearchStroke",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(11f, 4f)
                curveTo(14.87f, 4f, 18f, 7.13f, 18f, 11f)
                curveTo(18f, 14.87f, 14.87f, 18f, 11f, 18f)
                curveTo(7.13f, 18f, 4f, 14.87f, 4f, 11f)
                curveTo(4f, 7.13f, 7.13f, 4f, 11f, 4f)
                close()
                moveTo(16.2f, 16.2f)
                lineTo(20f, 20f)
            }
        }.build()
    }

    /**
     * Clean Account person icon for the bottom-left avatar circle.
     */
    val AccountPerson: ImageVector by lazy {
        ImageVector.Builder(
            name = "AccountPerson",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 4.5f)
                curveTo(14.07f, 4.5f, 15.75f, 6.18f, 15.75f, 8.25f)
                curveTo(15.75f, 10.32f, 14.07f, 12f, 12f, 12f)
                curveTo(9.93f, 12f, 8.25f, 10.32f, 8.25f, 8.25f)
                curveTo(8.25f, 6.18f, 9.93f, 4.5f, 12f, 4.5f)
                close()
                moveTo(5.5f, 19.5f)
                curveTo(5.5f, 16.46f, 8.41f, 14.5f, 12f, 14.5f)
                curveTo(15.59f, 14.5f, 18.5f, 16.46f, 18.5f, 19.5f)
            }
        }.build()
    }

    // -------------------------------------------------------------------------
    // Sidebar Icons — Unified thin-stroke (1.75dp round-cap/join) Lucide set
    // matching windface.pro/dashboard with razor-sharp mobile clarity.
    // -------------------------------------------------------------------------

    val SidebarClose: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarClose",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(18f, 6f)
                lineTo(6f, 18f)
                moveTo(6f, 6f)
                lineTo(18f, 18f)
            }
        }.build()
    }

    val SidebarPlus: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarPlus",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 5f)
                lineTo(12f, 19f)
                moveTo(5f, 12f)
                lineTo(19f, 12f)
            }
        }.build()
    }

    /**
     * Smooth circular speech bubble with bottom-left teardrop tail (Lucide message-circle).
     */
    val SidebarChat: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarChat",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(7.9f, 20f)
                arcTo(
                    horizontalEllipseRadius = 9f,
                    verticalEllipseRadius = 9f,
                    theta = 0f,
                    isMoreThanHalf = true,
                    isPositiveArc = false,
                    x1 = 4f,
                    y1 = 16.1f
                )
                lineTo(2.7f, 21.3f)
                close()
            }
        }.build()
    }

    /**
     * 45-degree diagonal two-link chain icon (Lucide link) for Connections.
     */
    val SidebarLink: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarLink",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(10f, 13f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = 7.54f,
                    dy1 = 0.54f
                )
                lineToRelative(3f, -3f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = -7.07f,
                    dy1 = -7.07f
                )
                lineToRelative(-1.72f, 1.71f)
            }
            path(
                stroke = stroke,
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(14f, 11f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = -7.54f,
                    dy1 = -0.54f
                )
                lineToRelative(-3f, 3f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = 7.07f,
                    dy1 = 7.07f
                )
                lineToRelative(1.71f, -1.71f)
            }
        }.build()
    }

    /**
     * Vertical electric plug icon with two upper prongs, rim, rounded U-body, and lower stem (Lucide plug) for Integrations.
     */
    val SidebarPlug: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarPlug",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                // Two vertical prongs
                moveTo(9f, 3f)
                lineTo(9f, 7.5f)
                moveTo(15f, 3f)
                lineTo(15f, 7.5f)
                // Flat collar bar
                moveTo(5.5f, 7.5f)
                lineTo(18.5f, 7.5f)
                // Rounded U-shaped plug housing
                moveTo(7f, 7.5f)
                verticalLineTo(12f)
                curveTo(7f, 14.76f, 9.24f, 17f, 12f, 17f)
                curveTo(14.76f, 17f, 17f, 14.76f, 17f, 12f)
                verticalLineTo(7.5f)
                // Lower cord stem
                moveTo(12f, 17f)
                lineTo(12f, 21f)
            }
        }.build()
    }

    /**
     * Refined thin-stroke circular clock (Lucide clock) for Nudges.
     */
    val SidebarClock: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarClock",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 3f)
                curveTo(16.97f, 3f, 21f, 7.03f, 21f, 12f)
                curveTo(21f, 16.97f, 16.97f, 21f, 12f, 21f)
                curveTo(7.03f, 21f, 3f, 16.97f, 3f, 12f)
                curveTo(3f, 7.03f, 7.03f, 3f, 12f, 3f)
                close()
                moveTo(12f, 7f)
                lineTo(12f, 12f)
                lineTo(15.5f, 14f)
            }
        }.build()
    }

    /**
     * Thin-stroke magnifying glass (Lucide search) for TASKS header & search bar.
     */
    val SidebarSearch: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarSearch",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(11f, 4f)
                curveTo(14.87f, 4f, 18f, 7.13f, 18f, 11f)
                curveTo(18f, 14.87f, 14.87f, 18f, 11f, 18f)
                curveTo(7.13f, 18f, 4f, 14.87f, 4f, 11f)
                curveTo(4f, 7.13f, 7.13f, 4f, 11f, 4f)
                close()
                moveTo(16.1f, 16.1f)
                lineTo(20.5f, 20.5f)
            }
        }.build()
    }

    /**
     * Thin-stroke dual-arc sync icon (Lucide refresh-cw) for Supabase chat sync.
     */
    val SidebarRefresh: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarRefresh",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(21f, 12f)
                arcToRelative(9f, 9f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -9f, dy1 = -9f)
                arcToRelative(9.75f, 9.75f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -6.74f, dy1 = 2.74f)
                lineTo(3f, 8f)
                moveTo(3f, 3f)
                verticalLineToRelative(5f)
                horizontalLineToRelative(5f)
                moveTo(3f, 12f)
                arcToRelative(9f, 9f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 9f, dy1 = 9f)
                arcToRelative(9.75f, 9.75f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 6.74f, dy1 = -2.74f)
                lineTo(21f, 16f)
                moveTo(16f, 16f)
                horizontalLineToRelative(5f)
                verticalLineToRelative(5f)
            }
        }.build()
    }

    /**
     * Airy 6-tooth thin-stroke settings gear (Lucide settings) for the bottom profile card.
     */
    val SidebarSettings: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarSettings",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 1.95f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12.22f, 2f)
                horizontalLineToRelative(-0.44f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -2f, dy1 = 2f)
                verticalLineToRelative(0.18f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1f, dy1 = 1.73f)
                lineToRelative(-0.43f, 0.25f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -2f, dy1 = 0f)
                lineToRelative(-0.15f, -0.08f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -2.73f, dy1 = 0.73f)
                lineToRelative(-0.22f, 0.38f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0.73f, dy1 = 2.73f)
                lineToRelative(0.15f, 0.1f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = 1.72f)
                verticalLineToRelative(0.51f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1f, dy1 = 1.74f)
                lineToRelative(-0.15f, 0.09f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -0.73f, dy1 = 2.73f)
                lineToRelative(0.22f, 0.38f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 2.73f, dy1 = 0.73f)
                lineToRelative(0.15f, -0.08f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 2f, dy1 = 0f)
                lineToRelative(0.43f, 0.25f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = 1.73f)
                verticalLineTo(20f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 2f, dy1 = 2f)
                horizontalLineToRelative(0.44f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 2f, dy1 = -2f)
                verticalLineToRelative(-0.18f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = -1.73f)
                lineToRelative(0.43f, -0.25f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 2f, dy1 = 0f)
                lineToRelative(0.15f, 0.08f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 2.73f, dy1 = -0.73f)
                lineToRelative(0.22f, -0.39f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -0.73f, dy1 = -2.73f)
                lineToRelative(-0.15f, -0.08f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1f, dy1 = -1.74f)
                verticalLineToRelative(-0.5f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = -1.74f)
                lineToRelative(0.15f, -0.09f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0.73f, dy1 = -2.73f)
                lineToRelative(-0.22f, -0.38f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -2.73f, dy1 = -0.73f)
                lineToRelative(-0.15f, 0.08f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -2f, dy1 = 0f)
                lineToRelative(-0.43f, -0.25f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1f, dy1 = -1.73f)
                verticalLineTo(4f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -2f, dy1 = -2f)
                close()
            }
            path(
                stroke = stroke,
                strokeLineWidth = 1.95f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 9f)
                curveTo(13.66f, 9f, 15f, 10.34f, 15f, 12f)
                curveTo(15f, 13.66f, 13.66f, 15f, 12f, 15f)
                curveTo(10.34f, 15f, 9f, 13.66f, 9f, 12f)
                curveTo(9f, 10.34f, 10.34f, 9f, 12f, 9f)
                close()
            }
        }.build()
    }

    /**
     * Delicate 3-dot horizontal overflow icon (Lucide ellipsis) for selected task rows.
     */
    val SidebarMoreDots: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarMoreDots",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val fill = SolidColor(Color.Black)
            path(fill = fill) {
                listOf(5.5f, 12f, 18.5f).forEach { cx ->
                    moveTo(cx, 10.5f)
                    curveTo(cx + 0.83f, 10.5f, cx + 1.5f, 11.17f, cx + 1.5f, 12f)
                    curveTo(cx + 1.5f, 12.83f, cx + 0.83f, 13.5f, cx, 13.5f)
                    curveTo(cx - 0.83f, 13.5f, cx - 1.5f, 12.83f, cx - 1.5f, 12f)
                    curveTo(cx - 1.5f, 11.17f, cx - 0.83f, 10.5f, cx, 10.5f)
                    close()
                }
            }
        }.build()
    }

    /**
     * Refined thin-stroke pin icon (Lucide pin) for pinned tasks and Pin menu item.
     */
    val SidebarPin: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarPin",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.1f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 17f)
                verticalLineTo(22f)
                moveTo(9f, 10.76f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1.11f, dy1 = 1.79f)
                lineToRelative(-1.78f, 0.9f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -1.11f, dy1 = 1.79f)
                verticalLineTo(16f)
                arcToRelative(1f, 1f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 1f, dy1 = 1f)
                horizontalLineToRelative(12f)
                arcToRelative(1f, 1f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 1f, dy1 = -1f)
                verticalLineToRelative(-0.76f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -1.11f, dy1 = -1.79f)
                lineToRelative(-1.78f, -0.9f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = -1.11f, dy1 = -1.79f)
                verticalLineTo(7f)
                arcToRelative(1f, 1f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = -1f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0f, dy1 = -4f)
                horizontalLineTo(8f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0f, dy1 = 4f)
                arcToRelative(1f, 1f, 0f, isMoreThanHalf = false, isPositiveArc = true, dx1 = 1f, dy1 = 1f)
                close()
            }
        }.build()
    }

    /**
     * Thin-stroke pencil icon (Lucide pencil) for task rename menu action.
     */
    val SidebarEdit: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarEdit",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.1f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(21.174f, 6.812f)
                arcToRelative(1f, 1f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -3.986f, dy1 = -3.987f)
                lineTo(3.842f, 16.174f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = -0.5f, dy1 = 0.83f)
                lineToRelative(-1.321f, 4.352f)
                arcToRelative(0.5f, 0.5f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0.623f, dy1 = 0.622f)
                lineToRelative(4.353f, -1.32f)
                arcToRelative(2f, 2f, 0f, isMoreThanHalf = false, isPositiveArc = false, dx1 = 0.83f, dy1 = -0.497f)
                close()
                moveTo(15f, 5f)
                lineToRelative(4f, 4f)
            }
        }.build()
    }

    /**
     * Thin-stroke trash icon (Lucide trash-2) for task delete menu action.
     */
    val SidebarTrash: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarTrash",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.1f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(3f, 6f)
                horizontalLineToRelative(18f)
                moveTo(19f, 6f)
                verticalLineToRelative(14f)
                curveToRelative(0f, 1f, -1f, 2f, -2f, 2f)
                horizontalLineTo(7f)
                curveToRelative(-1f, 0f, -2f, -1f, -2f, -2f)
                verticalLineTo(6f)
                moveTo(8f, 6f)
                verticalLineTo(4f)
                curveToRelative(0f, -1f, 1f, -2f, 2f, -2f)
                horizontalLineToRelative(4f)
                curveToRelative(1f, 0f, 2f, 1f, 2f, 2f)
                verticalLineToRelative(2f)
                moveTo(10f, 11f)
                verticalLineToRelative(6f)
                moveTo(14f, 11f)
                verticalLineToRelative(6f)
            }
        }.build()
    }

    /**
     * Minimal 2-line menu icon (`=`) for the floating top-left circular button.
     */
    val MenuTwoLines: ImageVector by lazy {
        ImageVector.Builder(
            name = "MenuTwoLines",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2.25f,
                strokeLineCap = StrokeCap.Round
            ) {
                moveTo(5.5f, 9.2f)
                lineTo(18.5f, 9.2f)
                moveTo(5.5f, 14.8f)
                lineTo(18.5f, 14.8f)
            }
        }.build()
    }

    /**
     * Circular outline plus icon for the muted "+ New task" sidebar row.
     */
    val PlusCircleOutline: ImageVector by lazy {
        ImageVector.Builder(
            name = "PlusCircleOutline",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 1.9f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 3f)
                curveTo(16.97f, 3f, 21f, 7.03f, 21f, 12f)
                curveTo(21f, 16.97f, 16.97f, 21f, 12f, 21f)
                curveTo(7.03f, 21f, 3f, 16.97f, 3f, 12f)
                curveTo(3f, 7.03f, 7.03f, 3f, 12f, 3f)
                close()
                moveTo(12f, 8.2f)
                lineTo(12f, 15.8f)
                moveTo(8.2f, 12f)
                lineTo(15.8f, 12f)
            }
        }.build()
    }

    /**
     * Crisp outline microphone icon for the soft-gray capsule composer.
     */
    val MicOutline: ImageVector by lazy {
        ImageVector.Builder(
            name = "MicOutline",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 2.8f)
                curveTo(13.66f, 2.8f, 15f, 4.14f, 15f, 5.8f)
                verticalLineTo(11.2f)
                curveTo(15f, 12.86f, 13.66f, 14.2f, 12f, 14.2f)
                curveTo(10.34f, 14.2f, 9f, 12.86f, 9f, 11.2f)
                verticalLineTo(5.8f)
                curveTo(9f, 4.14f, 10.34f, 2.8f, 12f, 2.8f)
                close()
            }
            path(
                stroke = stroke,
                strokeLineWidth = 2.0f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(18.5f, 10.5f)
                verticalLineTo(11.4f)
                curveTo(18.5f, 14.99f, 15.59f, 17.9f, 12f, 17.9f)
                curveTo(8.41f, 17.9f, 5.5f, 14.99f, 5.5f, 11.4f)
                verticalLineTo(10.5f)
                moveTo(12f, 17.9f)
                verticalLineTo(21.2f)
                moveTo(8.5f, 21.2f)
                horizontalLineTo(15.5f)
            }
        }.build()
    }

    /**
     * Solid filled electric plug icon for active Integrations bottom navigation tab.
     */
    val PlugSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "PlugSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val fill = SolidColor(Color.Black)
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.3f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(9f, 3f)
                lineTo(9f, 7.5f)
                moveTo(15f, 3f)
                lineTo(15f, 7.5f)
                moveTo(5.5f, 7.5f)
                lineTo(18.5f, 7.5f)
                moveTo(12f, 17f)
                lineTo(12f, 21f)
            }
            path(fill = fill) {
                moveTo(6.5f, 7.5f)
                horizontalLineTo(17.5f)
                verticalLineTo(12f)
                curveTo(17.5f, 15.04f, 15.04f, 17.5f, 12f, 17.5f)
                curveTo(8.96f, 17.5f, 6.5f, 15.04f, 6.5f, 12f)
                verticalLineTo(7.5f)
                close()
            }
        }.build()
    }

    /**
     * Solid filled clock icon with crisp cutout hands for active Nudges bottom navigation tab.
     */
    val ClockSolid: ImageVector by lazy {
        ImageVector.Builder(
            name = "ClockSolid",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            path(
                fill = SolidColor(Color.Black),
                pathFillType = PathFillType.EvenOdd
            ) {
                // Outer filled disk (r = 9.2)
                moveTo(12f, 2.8f)
                curveTo(17.08f, 2.8f, 21.2f, 6.92f, 21.2f, 12f)
                curveTo(21.2f, 17.08f, 17.08f, 21.2f, 12f, 21.2f)
                curveTo(6.92f, 21.2f, 2.8f, 17.08f, 2.8f, 12f)
                curveTo(2.8f, 6.92f, 6.92f, 2.8f, 12f, 2.8f)
                close()
                // Cutout clock hands (vertical 12->center -> diagonal 4 o'clock)
                moveTo(11f, 7f)
                verticalLineTo(12.4f)
                lineTo(15.2f, 14.9f)
                lineTo(16.2f, 13.2f)
                lineTo(13f, 11.3f)
                verticalLineTo(7f)
                horizontalLineTo(11f)
                close()
            }
        }.build()
    }

    /**
     * Bold active diagonal two-link icon for active Connections bottom navigation tab.
     */
    val LinkBold: ImageVector by lazy {
        ImageVector.Builder(
            name = "LinkBold",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.7f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(10f, 13f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = 7.54f,
                    dy1 = 0.54f
                )
                lineToRelative(3f, -3f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = -7.07f,
                    dy1 = -7.07f
                )
                lineToRelative(-1.72f, 1.71f)
            }
            path(
                stroke = stroke,
                strokeLineWidth = 2.7f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(14f, 11f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = -7.54f,
                    dy1 = -0.54f
                )
                lineToRelative(-3f, 3f)
                arcToRelative(
                    a = 5f,
                    b = 5f,
                    theta = 0f,
                    isMoreThanHalf = false,
                    isPositiveArc = false,
                    dx1 = 7.07f,
                    dy1 = 7.07f
                )
                lineToRelative(1.71f, -1.71f)
            }
        }.build()
    }

    /**
     * Clean outline user icon matching the sidebar's Lucide stroke weight.
     */
    val SidebarUser: ImageVector by lazy {
        ImageVector.Builder(
            name = "SidebarUser",
            defaultWidth = 24.dp,
            defaultHeight = 24.dp,
            viewportWidth = 24f,
            viewportHeight = 24f
        ).apply {
            val stroke = SolidColor(Color.Black)
            path(
                stroke = stroke,
                strokeLineWidth = 2.15f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            ) {
                moveTo(12f, 4.5f)
                curveTo(14.21f, 4.5f, 16f, 6.29f, 16f, 8.5f)
                curveTo(16f, 10.71f, 14.21f, 12.5f, 12f, 12.5f)
                curveTo(9.79f, 12.5f, 8f, 10.71f, 8f, 8.5f)
                curveTo(8f, 6.29f, 9.79f, 4.5f, 12f, 4.5f)
                close()
                moveTo(5f, 20f)
                curveTo(5f, 16.96f, 8.13f, 15f, 12f, 15f)
                curveTo(15.87f, 15f, 19f, 16.96f, 19f, 20f)
            }
        }.build()
    }
}
