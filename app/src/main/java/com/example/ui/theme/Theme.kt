package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val WindfaceColorScheme = lightColorScheme(
    primary = WindPink,
    onPrimary = WindSurfaceWhite,
    primaryContainer = WindPinkSoft,
    onPrimaryContainer = Zinc900,
    secondary = WindLavender,
    onSecondary = WindLavenderInk,
    secondaryContainer = Zinc100,
    onSecondaryContainer = Zinc900,
    tertiary = WindMint,
    onTertiary = WindMintInk,
    tertiaryContainer = WindMintBg,
    onTertiaryContainer = WindMintInk,
    background = WindPastelBg,
    onBackground = Zinc950,
    surface = WindSurfaceWhite,
    onSurface = Zinc950,
    surfaceVariant = Zinc100,
    onSurfaceVariant = Zinc600,
    outline = Zinc200,
    outlineVariant = Zinc300,
    error = Rose600,
    onError = WindSurfaceWhite,
    errorContainer = Rose50,
    onErrorContainer = Rose600
)

val WindfaceShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun WindfaceTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = WindfaceColorScheme,
        typography = WindfaceTypography,
        shapes = WindfaceShapes,
        content = content
    )
}
