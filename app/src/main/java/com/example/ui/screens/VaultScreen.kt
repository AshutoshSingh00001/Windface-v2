package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.domain.VaultCategory
import com.example.domain.VaultDocument
import com.example.domain.VaultPermission
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite

@Composable
fun VaultScreen(
    docs: List<VaultDocument>,
    onSaveDoc: (
        existingId: String?,
        heading: String,
        description: String,
        category: VaultCategory,
        docType: String,
        holderName: String,
        identifierNumber: String,
        issuedBy: String,
        validUntil: String,
        notes: String,
        permission: VaultPermission
    ) -> Unit,
    onSetPermission: (String, VaultPermission) -> Unit,
    onDeleteDoc: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    var selectedCategory by remember { mutableStateOf<VaultCategory?>(null) }
    var inspectingDoc by remember { mutableStateOf<VaultDocument?>(null) }
    var editingDoc by remember { mutableStateOf<VaultDocument?>(null) }
    var showCreateModal by remember { mutableStateOf(false) }

    val filteredDocs = remember(docs, selectedCategory) {
        if (selectedCategory == null) docs else docs.filter { it.category == selectedCategory }
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(WindSurfaceWhite),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "Vault",
                    style = MaterialTheme.typography.headlineMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 26.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = (-0.5).sp
                    ),
                    color = Color(0xFF111113)
                )
                Text(
                    text = "Store IDs, addresses, and official records with per-card Agent permissions.",
                    style = MaterialTheme.typography.bodyMedium.copy(
                        fontFamily = InterFontFamily,
                        fontSize = 14.5.sp,
                        lineHeight = 21.sp
                    ),
                    color = Color(0xFF6E6E77)
                )
            }
        }

        item {
            Surface(
                modifier = Modifier
                    .height(42.dp)
                    .clip(CircleShape)
                    .clickable {
                        editingDoc = null
                        showCreateModal = true
                    }
                    .testTag("vault_add_button"),
                shape = CircleShape,
                color = Color(0xFF111113)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 18.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Add,
                        contentDescription = null,
                        tint = WindSurfaceWhite,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(
                        text = "Add card",
                        style = MaterialTheme.typography.labelLarge.copy(
                            fontFamily = InterFontFamily,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = WindSurfaceWhite
                    )
                }
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    VaultCategoryPill(
                        label = "All",
                        count = docs.size,
                        selected = selectedCategory == null,
                        onClick = { selectedCategory = null }
                    )
                }
                items(
                    listOf(
                        VaultCategory.GOVERNMENT_ID,
                        VaultCategory.ADDRESS,
                        VaultCategory.PERSONAL_INFO,
                        VaultCategory.OFFICIAL_RECORD
                    )
                ) { cat ->
                    VaultCategoryPill(
                        label = cat.displayLabel,
                        count = docs.count { it.category == cat },
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = if (selectedCategory == cat) null else cat }
                    )
                }
            }
        }

        if (filteredDocs.isEmpty()) {
            item {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(22.dp),
                    color = Color(0xFFF7F7F9),
                    border = BorderStroke(1.dp, Color(0xFFECECF0))
                ) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Surface(
                            modifier = Modifier.size(48.dp),
                            shape = CircleShape,
                            color = WindSurfaceWhite,
                            border = BorderStroke(1.dp, Color(0xFFE8E8ED))
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Default.Lock,
                                    contentDescription = null,
                                    tint = Color(0xFF18181B),
                                    modifier = Modifier.size(21.dp)
                                )
                            }
                        }
                        Text(
                            text = "Your Vault is empty",
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF111113)
                        )
                        Text(
                            text = "Add delivery addresses, PAN, Aadhaar, or passport records so Windface can fill forms automatically.",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.5.sp,
                                lineHeight = 19.sp
                            ),
                            color = Color(0xFF71717A)
                        )
                    }
                }
            }
        } else {
            items(filteredDocs, key = { it.id }) { doc ->
                VaultCardItem(
                    doc = doc,
                    onClick = { inspectingDoc = doc },
                    onEdit = {
                        editingDoc = doc
                        showCreateModal = true
                    },
                    onDelete = { onDeleteDoc(doc.id) }
                )
            }
        }

        item { Spacer(Modifier.height(12.dp)) }
    }

    inspectingDoc?.let { doc ->
        AlertDialog(
            onDismissRequest = { inspectingDoc = null },
            containerColor = WindSurfaceWhite,
            shape = RoundedCornerShape(24.dp),
            title = {
                Text(
                    text = doc.heading,
                    style = MaterialTheme.typography.titleLarge.copy(fontFamily = InterFontFamily)
                )
            },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(
                        text = "${doc.category.displayLabel}${if (doc.docType.isNotBlank()) " · ${doc.docType}" else ""}",
                        style = MaterialTheme.typography.labelMedium.copy(fontFamily = InterFontFamily),
                        color = Color(0xFF6E6E77)
                    )
                    if (doc.description.isNotBlank()) Text(doc.description, style = MaterialTheme.typography.bodyMedium)
                    if (doc.holderName.isNotBlank()) Text("Holder: ${doc.holderName}", style = MaterialTheme.typography.bodyMedium)
                    if (doc.identifierNumber.isNotBlank()) Text("ID / Number: ${doc.identifierNumber}", style = MaterialTheme.typography.bodyMedium)
                    if (doc.issuedBy.isNotBlank()) Text("Issued By: ${doc.issuedBy}", style = MaterialTheme.typography.bodySmall, color = Color(0xFF71717A))
                    if (doc.validUntil.isNotBlank()) Text("Valid Until: ${doc.validUntil}", style = MaterialTheme.typography.bodySmall, color = Color(0xFF71717A))
                    if (doc.notes.isNotBlank()) Text("Notes: ${doc.notes}", style = MaterialTheme.typography.bodySmall, color = Color(0xFF52525B))

                    Text("Agent Permission:", style = MaterialTheme.typography.labelLarge, color = Color(0xFF111113))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        VaultPermission.entries.forEach { perm ->
                            FilterChip(
                                selected = doc.agentPermission == perm,
                                onClick = {
                                    onSetPermission(doc.id, perm)
                                    inspectingDoc = doc.copy(agentPermission = perm)
                                },
                                label = { Text(perm.label) }
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { inspectingDoc = null }) { Text("Close", color = Color(0xFF111113)) }
            }
        )
    }

    if (showCreateModal) {
        VaultEditorDialog(
            initial = editingDoc,
            onDismiss = { showCreateModal = false },
            onSave = { heading, desc, cat, type, holder, number, issued, valid, notes, perm ->
                showCreateModal = false
                onSaveDoc(editingDoc?.id, heading, desc, cat, type, holder, number, issued, valid, notes, perm)
            }
        )
    }
}

@Composable
private fun VaultCategoryPill(
    label: String,
    count: Int,
    selected: Boolean,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .height(36.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick),
        shape = CircleShape,
        color = if (selected) Color(0xFF111113) else Color(0xFFF3F3F5)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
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
            Text(
                text = "$count",
                style = MaterialTheme.typography.labelSmall.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 12.sp
                ),
                color = if (selected) Color(0xFFB4B4BD) else Color(0xFF8E8E98)
            )
        }
    }
}

@Composable
private fun VaultCardItem(
    doc: VaultDocument,
    onClick: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(22.dp),
        color = WindSurfaceWhite,
        border = BorderStroke(
            1.dp,
            when (doc.agentPermission) {
                VaultPermission.ALLOWED -> Color(0xFFA7F3D0)
                VaultPermission.ASK_FIRST -> Color(0xFFFDE68A)
                VaultPermission.BLOCKED -> Color(0xFFFECACA)
            }
        )
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f)
                ) {
                    Surface(
                        modifier = Modifier.size(42.dp),
                        shape = RoundedCornerShape(12.dp),
                        color = Color(0xFFF5F5F7)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = Icons.Default.Badge,
                                contentDescription = null,
                                tint = Color(0xFF18181B),
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = doc.heading,
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 15.5.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = Color(0xFF111113),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = doc.category.displayLabel,
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                            color = Color(0xFF71717A)
                        )
                    }
                }

                Surface(
                    shape = CircleShape,
                    color = when (doc.agentPermission) {
                        VaultPermission.ALLOWED -> Color(0xFFECFDF5)
                        VaultPermission.ASK_FIRST -> Color(0xFFFFFBEB)
                        VaultPermission.BLOCKED -> Color(0xFFFFF1F2)
                    },
                    border = BorderStroke(
                        1.dp,
                        when (doc.agentPermission) {
                            VaultPermission.ALLOWED -> Color(0xFFA7F3D0)
                            VaultPermission.ASK_FIRST -> Color(0xFFFDE68A)
                            VaultPermission.BLOCKED -> Color(0xFFFECACA)
                        }
                    )
                ) {
                    Text(
                        text = doc.agentPermission.label,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontFamily = InterFontFamily,
                            fontWeight = FontWeight.Medium
                        ),
                        color = when (doc.agentPermission) {
                            VaultPermission.ALLOWED -> Color(0xFF047857)
                            VaultPermission.ASK_FIRST -> Color(0xFFB45309)
                            VaultPermission.BLOCKED -> Color(0xFFDC2626)
                        },
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                    )
                }
            }

            if (doc.holderName.isNotBlank() || doc.identifierNumber.isNotBlank()) {
                val summary = listOf(doc.holderName, doc.identifierNumber).filter { it.isNotBlank() }.joinToString(" · ")
                Text(
                    text = summary,
                    style = MaterialTheme.typography.bodyMedium.copy(fontFamily = InterFontFamily),
                    color = Color(0xFF52525B)
                )
            }

            HorizontalDivider(color = Color(0xFFF1F1F4))

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = onEdit, modifier = Modifier.size(40.dp)) {
                    Icon(Icons.Default.Edit, contentDescription = "Edit Vault card", tint = Color(0xFF3F3F46), modifier = Modifier.size(19.dp))
                }
                IconButton(onClick = onDelete, modifier = Modifier.size(40.dp)) {
                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete Vault card", tint = Color(0xFF71717A), modifier = Modifier.size(19.dp))
                }
            }
        }
    }
}

@Composable
private fun VaultEditorDialog(
    initial: VaultDocument?,
    onDismiss: () -> Unit,
    onSave: (String, String, VaultCategory, String, String, String, String, String, String, VaultPermission) -> Unit
) {
    var heading by remember { mutableStateOf(initial?.heading.orEmpty()) }
    var description by remember { mutableStateOf(initial?.description.orEmpty()) }
    var category by remember { mutableStateOf(initial?.category ?: VaultCategory.GOVERNMENT_ID) }
    var docType by remember { mutableStateOf(initial?.docType.orEmpty()) }
    var holderName by remember { mutableStateOf(initial?.holderName.orEmpty()) }
    var identifierNumber by remember { mutableStateOf(initial?.identifierNumber.orEmpty()) }
    var issuedBy by remember { mutableStateOf(initial?.issuedBy.orEmpty()) }
    var validUntil by remember { mutableStateOf(initial?.validUntil.orEmpty()) }
    var notes by remember { mutableStateOf(initial?.notes.orEmpty()) }
    var permission by remember { mutableStateOf(initial?.agentPermission ?: VaultPermission.ALLOWED) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = WindSurfaceWhite,
        shape = RoundedCornerShape(24.dp),
        title = {
            Text(
                text = if (initial == null) "New Vault Card" else "Edit Vault Card",
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = InterFontFamily)
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = heading,
                    onValueChange = { heading = it },
                    label = { Text("Heading (e.g. Home Address / PAN Card)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("vault_dialog_heading")
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(VaultCategory.entries) { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { category = cat },
                            label = { Text(cat.displayLabel) }
                        )
                    }
                }
                OutlinedTextField(
                    value = holderName,
                    onValueChange = { holderName = it },
                    label = { Text("Holder Name") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = identifierNumber,
                    onValueChange = { identifierNumber = it },
                    label = { Text("ID / Address / Number") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Description / Street Details") },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = issuedBy,
                    onValueChange = { issuedBy = it },
                    label = { Text("Issued By (optional)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = validUntil,
                    onValueChange = { validUntil = it },
                    label = { Text("Valid Until (optional)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Text("Agent Permission:", style = MaterialTheme.typography.labelLarge)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    VaultPermission.entries.forEach { perm ->
                        FilterChip(
                            selected = permission == perm,
                            onClick = { permission = perm },
                            label = { Text(perm.label) }
                        )
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(heading, description, category, docType, holderName, identifierNumber, issuedBy, validUntil, notes, permission)
                },
                enabled = heading.isNotBlank(),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF111113), contentColor = WindSurfaceWhite),
                modifier = Modifier.testTag("vault_dialog_save")
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel", color = Color(0xFF52525B)) }
        }
    )
}
