package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.example.domain.IntegrationActionSchema
import com.example.domain.IntegrationItem
import com.example.ui.components.WindfaceIcons
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.WindSurfaceWhite

@Composable
fun IntegrationsScreen(
    integrations: List<IntegrationItem>,
    onConnect: (IntegrationItem) -> Unit,
    onDisconnect: (String) -> Unit,
    onRefresh: () -> Unit,
    onExecuteAction: (appId: String, slug: String, argsJson: String, onResult: (String) -> Unit) -> Unit,
    modifier: Modifier = Modifier
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }
    var inspectingApp by remember { mutableStateOf<IntegrationItem?>(null) }

    val categories = remember(integrations) {
        integrations.map { it.category }.distinct()
    }
    val connectedCount = integrations.count { it.isConnected }

    val filtered = remember(integrations, searchQuery, selectedCategory) {
        val q = searchQuery.trim().lowercase()
        integrations.filter { item ->
            val catOk = when (selectedCategory) {
                "All" -> true
                "Connected" -> item.isConnected
                else -> item.category == selectedCategory
            }
            val qOk = q.isBlank() ||
                item.name.lowercase().contains(q) ||
                item.description.lowercase().contains(q) ||
                item.category.lowercase().contains(q) ||
                item.id.lowercase().contains(q)
            catOk && qOk
        }.sortedByDescending { it.isConnected }
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(WindSurfaceWhite),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Airy Minimal Header + Sync Pill
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Integrations",
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.3).sp
                    ),
                    color = Color(0xFF09090B),
                    modifier = Modifier.weight(1f)
                )

                Spacer(Modifier.width(10.dp))

                Surface(
                    modifier = Modifier
                        .heightIn(min = 40.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onRefresh)
                        .testTag("integrations_refresh_button"),
                    shape = CircleShape,
                    color = Color(0xFFF3F3F5)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(7.dp)
                    ) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarRefresh,
                            contentDescription = "Sync Connections",
                            tint = Color(0xFF09090B),
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = "Sync",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.5.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF09090B)
                        )
                    }
                }
            }
        }

        // Borderless Soft-Gray Capsule Search Box
        item {
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = CircleShape,
                color = Color(0xFFF2F2F4)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Icon(
                        imageVector = WindfaceIcons.SidebarSearch,
                        contentDescription = null,
                        tint = Color(0xFF8E8E98),
                        modifier = Modifier.size(18.dp)
                    )
                    Box(modifier = Modifier.weight(1f)) {
                        if (searchQuery.isEmpty()) {
                            Text(
                                text = "Search apps, scopes, or actions...",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 15.sp
                                ),
                                color = Color(0xFFA1A1AA),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        BasicTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            singleLine = true,
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.sp,
                                color = Color(0xFF09090B)
                            ),
                            cursorBrush = SolidColor(Color(0xFFE60067)),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("integrations_search_input")
                        )
                    }
                }
            }
        }

        // Ink-Black Active Category Pills
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    IntegrationCategoryPill(
                        label = "All (${integrations.size})",
                        selected = selectedCategory == "All",
                        onClick = { selectedCategory = "All" }
                    )
                }
                item {
                    IntegrationCategoryPill(
                        label = "Connected ($connectedCount)",
                        selected = selectedCategory == "Connected",
                        onClick = { selectedCategory = "Connected" }
                    )
                }
                items(categories) { cat ->
                    val count = integrations.count { it.category == cat }
                    IntegrationCategoryPill(
                        label = "$cat ($count)",
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = if (selectedCategory == cat) "All" else cat }
                    )
                }
            }
        }

        // Borderless Airy Integration App Cards
        items(filtered, key = { it.id }) { app ->
            IntegrationAppCard(
                app = app,
                onInspect = { inspectingApp = app },
                onConnect = { onConnect(app) },
                onDisconnect = { onDisconnect(app.id) }
            )
        }

        item { Spacer(Modifier.height(12.dp)) }
    }

    inspectingApp?.let { app ->
        IntegrationInspectorDialog(
            app = app,
            onDismiss = { inspectingApp = null },
            onConnect = { onConnect(app) },
            onExecuteAction = onExecuteAction
        )
    }
}

@Composable
private fun IntegrationCategoryPill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(38.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick),
        shape = CircleShape,
        color = if (selected) Color(0xFF09090B) else Color(0xFFF3F3F5)
    ) {
        Box(
            modifier = Modifier.padding(horizontal = 15.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                ),
                color = if (selected) WindSurfaceWhite else Color(0xFF3F3F46)
            )
        }
    }
}

@Composable
private fun IntegrationAppCard(
    app: IntegrationItem,
    onInspect: () -> Unit,
    onConnect: () -> Unit,
    onDisconnect: () -> Unit
) {
    val actionsCount = maxOf(app.actions.size, app.actionCount)

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .clickable(onClick = onInspect)
            .testTag("integration_card_${app.id}"),
        shape = RoundedCornerShape(22.dp),
        color = Color(0xFFF4F4F7)
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Surface(
                        modifier = Modifier.size(46.dp),
                        shape = RoundedCornerShape(14.dp),
                        color = WindSurfaceWhite
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            if (app.iconUrl.isNotBlank()) {
                                AsyncImage(
                                    model = app.iconUrl,
                                    contentDescription = "${app.name} icon",
                                    modifier = Modifier.size(26.dp)
                                )
                            } else {
                                Text(
                                    text = app.name.take(2).uppercase(),
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontWeight = FontWeight.Bold
                                    ),
                                    color = Color(0xFF09090B)
                                )
                            }
                        }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Text(
                            text = app.name,
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF09090B),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = app.category,
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 12.5.sp
                            ),
                            color = Color(0xFF8E8E98)
                        )
                    }
                }

                Spacer(Modifier.width(8.dp))

                Surface(
                    shape = CircleShape,
                    color = if (app.isConnected) Color(0xFFDCFCE7) else WindSurfaceWhite
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(6.dp)
                                .clip(CircleShape)
                                .background(if (app.isConnected) Color(0xFF10B981) else Color(0xFFD4D4D8))
                        )
                        Text(
                            text = if (app.isConnected) "Connected" else "Available",
                            style = MaterialTheme.typography.labelMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium
                            ),
                            color = if (app.isConnected) Color(0xFF047857) else Color(0xFF71717A)
                        )
                    }
                }
            }

            Text(
                text = app.description,
                style = MaterialTheme.typography.bodyMedium.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    lineHeight = 19.5.sp
                ),
                color = Color(0xFF6E6E77),
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .clickable(onClick = onInspect)
                        .padding(horizontal = 4.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Bolt,
                        contentDescription = null,
                        tint = Color(0xFFE60067),
                        modifier = Modifier.size(15.dp)
                    )
                    Text(
                        text = "$actionsCount actions",
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium
                        ),
                        color = Color(0xFF52525B)
                    )
                }

                if (app.isConnected) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Surface(
                            modifier = Modifier
                                .height(36.dp)
                                .clip(CircleShape)
                                .clickable(onClick = onConnect),
                            shape = CircleShape,
                            color = WindSurfaceWhite
                        ) {
                            Box(
                                modifier = Modifier.padding(horizontal = 14.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Reconnect",
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Medium
                                    ),
                                    color = Color(0xFF09090B)
                                )
                            }
                        }

                        Surface(
                            modifier = Modifier
                                .height(36.dp)
                                .clip(CircleShape)
                                .clickable(onClick = onDisconnect),
                            shape = CircleShape,
                            color = Color(0xFFFFE4E6)
                        ) {
                            Box(
                                modifier = Modifier.padding(horizontal = 14.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = "Disconnect",
                                    style = MaterialTheme.typography.labelLarge.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Medium
                                    ),
                                    color = Color(0xFFE11D48)
                                )
                            }
                        }
                    }
                } else {
                    Surface(
                        modifier = Modifier
                            .height(38.dp)
                            .clip(CircleShape)
                            .clickable(onClick = onConnect),
                        shape = CircleShape,
                        color = Color(0xFF09090B)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 16.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                imageVector = WindfaceIcons.SidebarPlus,
                                contentDescription = null,
                                tint = WindSurfaceWhite,
                                modifier = Modifier.size(15.dp)
                            )
                            Text(
                                text = "Connect",
                                style = MaterialTheme.typography.labelLarge.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 13.5.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = WindSurfaceWhite
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun IntegrationInspectorDialog(
    app: IntegrationItem,
    onDismiss: () -> Unit,
    onConnect: () -> Unit,
    onExecuteAction: (String, String, String, (String) -> Unit) -> Unit
) {
    var selectedAction by remember(app.id) { mutableStateOf<IntegrationActionSchema?>(app.actions.firstOrNull()) }
    var argsJson by remember(selectedAction?.slug) { mutableStateOf(selectedAction?.sampleArgsJson ?: "{}") }
    var resultText by remember { mutableStateOf<String?>(null) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = WindSurfaceWhite,
        shape = RoundedCornerShape(24.dp),
        title = {
            Text(
                text = "${app.name} Actions",
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = InterFontFamily)
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text(
                    text = app.description,
                    style = MaterialTheme.typography.bodyMedium.copy(fontFamily = InterFontFamily),
                    color = Color(0xFF52525B)
                )

                if (!app.isConnected) {
                    Button(
                        onClick = onConnect,
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFF09090B),
                            contentColor = WindSurfaceWhite
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 44.dp)
                    ) {
                        Text("Authorize ${app.name} via Composio")
                    }
                }

                if (app.actions.isNotEmpty()) {
                    Text(
                        text = "Action Schemas",
                        style = MaterialTheme.typography.titleMedium.copy(fontFamily = InterFontFamily),
                        color = Color(0xFF09090B)
                    )
                    app.actions.forEach { act ->
                        val active = selectedAction?.slug == act.slug
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (active) Color(0xFFECECF0) else Color(0xFFF5F5F7),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .clickable { selectedAction = act }
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp)
                            ) {
                                Text(
                                    text = act.slug,
                                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = JetBrainsMonoFamily),
                                    color = Color(0xFF09090B),
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = act.description,
                                    style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                                    color = Color(0xFF6E6E77)
                                )
                            }
                        }
                    }

                    selectedAction?.let { act ->
                        OutlinedTextField(
                            value = argsJson,
                            onValueChange = { argsJson = it },
                            label = { Text("JSON Arguments") },
                            minLines = 3,
                            shape = RoundedCornerShape(14.dp),
                            textStyle = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMonoFamily),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Button(
                            onClick = {
                                onExecuteAction(app.id, act.slug, argsJson) { out ->
                                    resultText = out
                                }
                            },
                            shape = CircleShape,
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 46.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFF09090B),
                                contentColor = WindSurfaceWhite
                            )
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Test Execute ${act.name}")
                        }
                    }

                    resultText?.let { out ->
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color(0xFFF4F4F6),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = out,
                                style = MaterialTheme.typography.bodySmall.copy(fontFamily = JetBrainsMonoFamily),
                                color = Color(0xFF18181B),
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Close", color = Color(0xFF09090B)) }
        }
    )
}
