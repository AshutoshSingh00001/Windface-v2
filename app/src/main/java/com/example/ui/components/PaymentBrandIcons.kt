package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite

/**
 * Clean Paytm logotype badge: bold Paytm Navy (#002970) "Pay" + Cyan (#00BAF2) "tm"
 * inside a crisp white rounded pill.
 */
@Composable
fun PaytmBrandIcon(
    height: Dp = 28.dp,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .height(height)
            .width(height * 1.62f),
        shape = RoundedCornerShape(8.dp),
        color = WindSurfaceWhite,
        border = BorderStroke(0.6.dp, Color(0xFFE3F2FA))
    ) {
        Box(contentAlignment = Alignment.Center) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = "Pay",
                    fontFamily = InterFontFamily,
                    fontSize = (height.value * 0.43f).sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = (-0.5).sp,
                    color = Color(0xFF002970)
                )
                Text(
                    text = "tm",
                    fontFamily = InterFontFamily,
                    fontSize = (height.value * 0.43f).sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = (-0.4).sp,
                    color = Color(0xFF00BAF2)
                )
            }
        }
    }
}

/**
 * Crisp PhonePe royal purple (#5F259F) circular icon with balanced white geometric 'पे' mark.
 */
@Composable
fun PhonePeBrandIcon(
    size: Dp = 30.dp,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(Color(0xFF5F259F)),
        contentAlignment = Alignment.Center
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .padding(size * 0.21f)
        ) {
            val w = this.size.width
            val h = this.size.height
            val strokeW = w * 0.145f
            val stroke = Stroke(
                width = strokeW,
                cap = StrokeCap.Round,
                join = StrokeJoin.Round
            )

            // Signature top-left curving matra stroke above shirorekha
            val matra = Path().apply {
                moveTo(w * 0.62f, h * 0.30f)
                cubicTo(
                    w * 0.56f, h * 0.14f,
                    w * 0.36f, h * 0.04f,
                    w * 0.24f, h * 0.12f
                )
            }
            drawPath(path = matra, color = WindSurfaceWhite, style = stroke)

            // Crisp horizontal shirorekha bar
            drawLine(
                color = WindSurfaceWhite,
                start = Offset(w * 0.14f, h * 0.33f),
                end = Offset(w * 0.86f, h * 0.33f),
                strokeWidth = strokeW,
                cap = StrokeCap.Round
            )

            // Strong vertical right stem
            drawLine(
                color = WindSurfaceWhite,
                start = Offset(w * 0.68f, h * 0.34f),
                end = Offset(w * 0.68f, h * 0.90f),
                strokeWidth = strokeW,
                cap = StrokeCap.Round
            )

            // Smooth rounded Devanagari 'प' bowl joining right stem cleanly
            val bowl = Path().apply {
                moveTo(w * 0.28f, h * 0.35f)
                lineTo(w * 0.28f, h * 0.56f)
                cubicTo(
                    w * 0.28f, h * 0.75f,
                    w * 0.52f, h * 0.76f,
                    w * 0.67f, h * 0.60f
                )
            }
            drawPath(path = bowl, color = WindSurfaceWhite, style = stroke)
        }
    }
}

/**
 * Clean 4-color Google Pay 'G' circular badge drawn with precise brand arcs.
 */
@Composable
fun GooglePayBrandIcon(
    size: Dp = 30.dp,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier.size(size),
        shape = CircleShape,
        color = WindSurfaceWhite
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .padding(size * 0.17f)
        ) {
            val strokeWidth = this.size.minDimension * 0.22f
            val inset = strokeWidth / 2f
            val arcSize = Size(this.size.width - strokeWidth, this.size.height - strokeWidth)
            val topLeft = Offset(inset, inset)
            val stroke = Stroke(width = strokeWidth, cap = StrokeCap.Butt)

            // Red top arc
            drawArc(
                color = Color(0xFFEA4335),
                startAngle = -142f,
                sweepAngle = 98f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = stroke
            )
            // Yellow left arc
            drawArc(
                color = Color(0xFFFBBC05),
                startAngle = 144f,
                sweepAngle = 74f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = stroke
            )
            // Green bottom arc
            drawArc(
                color = Color(0xFF34A853),
                startAngle = 44f,
                sweepAngle = 102f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = stroke
            )
            // Blue right lower arc
            drawArc(
                color = Color(0xFF4285F4),
                startAngle = -6f,
                sweepAngle = 52f,
                useCenter = false,
                topLeft = topLeft,
                size = arcSize,
                style = stroke
            )
            // Blue horizontal crossbar of 'G'
            drawLine(
                color = Color(0xFF4285F4),
                start = Offset(this.size.width * 0.50f, this.size.height * 0.50f),
                end = Offset(this.size.width - inset * 0.25f, this.size.height * 0.50f),
                strokeWidth = strokeWidth * 0.90f,
                cap = StrokeCap.Butt
            )
        }
    }
}

/**
 * Clean borderless NPCI UPI mark: crisp italicized "UPI" paired with sleek Saffron (#F47920)
 * & India Green (#138808) forward triangles — no nested box or double border.
 */
@Composable
fun UpiLogoBrandIcon(
    height: Dp = 24.dp,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier.height(height),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Text(
            text = "UPI",
            fontFamily = InterFontFamily,
            fontSize = (height.value * 0.52f).sp,
            fontWeight = FontWeight.Black,
            fontStyle = FontStyle.Italic,
            letterSpacing = (-0.5).sp,
            color = Color(0xFF27272A)
        )
        Canvas(
            modifier = Modifier
                .height(height * 0.58f)
                .width(height * 0.50f)
        ) {
            val w = this.size.width
            val h = this.size.height

            // Saffron forward triangle (left)
            val saffron = Path().apply {
                moveTo(w * 0.20f, h * 0.04f)
                lineTo(w * 0.62f, h * 0.50f)
                lineTo(w * 0.04f, h * 0.96f)
                close()
            }
            drawPath(path = saffron, color = Color(0xFFF47920))

            // India Green forward triangle (right)
            val green = Path().apply {
                moveTo(w * 0.54f, h * 0.04f)
                lineTo(w * 0.96f, h * 0.50f)
                lineTo(w * 0.38f, h * 0.96f)
                close()
            }
            drawPath(path = green, color = Color(0xFF138808))
        }
    }
}
