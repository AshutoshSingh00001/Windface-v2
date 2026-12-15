package com.example.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Block
import androidx.compose.material.icons.filled.Cookie
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.example.R
import com.example.domain.AuthMethod
import com.example.domain.LoginStatus
import com.example.domain.WebsiteLoginItem
import com.example.domain.WindfaceGuardrails
import com.example.ui.components.WindfaceIcons
import com.example.ui.theme.InterFontFamily
import com.example.ui.theme.WindSurfaceWhite

private data class DirectoryAppSpec(
    val domain: String,
    val name: String,
    val category: String,
    val authSubtitle: String,
    val defaultMethod: AuthMethod,
    val description: String,
    val badgeText: String,
    val badgeBg: Color,
    val badgeFg: Color,
    @DrawableRes val localIconRes: Int? = null
)

private val INDIAN_APP_DIRECTORY: List<DirectoryAppSpec> = listOf(
    DirectoryAppSpec(
        domain = "dominos.co.in",
        name = "Domino's India",
        category = "Food & Quick Commerce",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Order pizzas, apply coupons, and track live kitchen status.",
        badgeText = "DM",
        badgeBg = Color(0xFFEFF6FF),
        badgeFg = Color(0xFF1D4ED8),
        localIconRes = R.drawable.img_logo_dominos
    ),
    DirectoryAppSpec(
        domain = "irctc.co.in",
        name = "IRCTC",
        category = "Travel & Transit",
        authSubtitle = "Password · Captcha",
        defaultMethod = AuthMethod.PASSWORD,
        description = "Book Indian Railways tickets, check Tatkal availability, and PNR status.",
        badgeText = "IR",
        badgeBg = Color(0xFFEEF2FF),
        badgeFg = Color(0xFF3730A3)
    ),
    DirectoryAppSpec(
        domain = "confirmtkt.com",
        name = "ConfirmTkt",
        category = "Travel & Transit",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Train seat availability, alternate routes, and PNR confirmation odds.",
        badgeText = "CT",
        badgeBg = Color(0xFFECFDF5),
        badgeFg = Color(0xFF15803D)
    ),
    DirectoryAppSpec(
        domain = "youtube.com",
        name = "YouTube",
        category = "Global Daily",
        authSubtitle = "Google Sign-in",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Check subscriptions, Watch Later queue, and summarize long videos.",
        badgeText = "YT",
        badgeBg = Color(0xFFFEF2F2),
        badgeFg = Color(0xFFDC2626)
    ),
    DirectoryAppSpec(
        domain = "blinkit.com",
        name = "Blinkit",
        category = "Food & Quick Commerce",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "10-minute groceries, dairy, fresh vegetables, and daily essentials.",
        badgeText = "BK",
        badgeBg = Color(0xFFFEF9C3),
        badgeFg = Color(0xFF854D0E)
    ),
    DirectoryAppSpec(
        domain = "zeptonow.com",
        name = "Zepto",
        category = "Food & Quick Commerce",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Instant grocery delivery, cafe snacks, and pantry restocks.",
        badgeText = "ZP",
        badgeBg = Color(0xFFF3E8FF),
        badgeFg = Color(0xFF6B21A8)
    ),
    DirectoryAppSpec(
        domain = "swiggy.com",
        name = "Swiggy",
        category = "Food & Quick Commerce",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Order restaurant meals, Instamart essentials, and track live riders.",
        badgeText = "SW",
        badgeBg = Color(0xFFFFF7ED),
        badgeFg = Color(0xFFEA580C)
    ),
    DirectoryAppSpec(
        domain = "zomato.com",
        name = "Zomato",
        category = "Food & Quick Commerce",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Discover top restaurants, reorder favorites, and book dining tables.",
        badgeText = "ZM",
        badgeBg = Color(0xFFFFF1F2),
        badgeFg = Color(0xFFE11D48)
    ),
    DirectoryAppSpec(
        domain = "flipkart.com",
        name = "Flipkart",
        category = "Shopping & Lifestyle",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Compare electronics prices, track shipments, and check bank offers.",
        badgeText = "FK",
        badgeBg = Color(0xFFEFF6FF),
        badgeFg = Color(0xFF2563EB)
    ),
    DirectoryAppSpec(
        domain = "amazon.in",
        name = "Amazon India",
        category = "Shopping & Lifestyle",
        authSubtitle = "Password · OTP",
        defaultMethod = AuthMethod.PASSWORD,
        description = "Browse Prime deals, check order history, and manage Subscribe & Save.",
        badgeText = "AZ",
        badgeBg = Color(0xFFFFFBEB),
        badgeFg = Color(0xFFB45309)
    ),
    DirectoryAppSpec(
        domain = "makemytrip.com",
        name = "MakeMyTrip",
        category = "Travel & Transit",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Track domestic flight fares, hotel bookings, and web check-in.",
        badgeText = "MT",
        badgeBg = Color(0xFFFEF2F2),
        badgeFg = Color(0xFFB91C1C)
    ),
    DirectoryAppSpec(
        domain = "redbus.in",
        name = "redBus",
        category = "Travel & Transit",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Book sleeper/AC intercity buses and track live boarding points.",
        badgeText = "RB",
        badgeBg = Color(0xFFFFF1F2),
        badgeFg = Color(0xFFBE123C),
        localIconRes = R.drawable.img_logo_redbus
    ),
    DirectoryAppSpec(
        domain = "digilocker.gov.in",
        name = "DigiLocker",
        category = "Govt & Identity",
        authSubtitle = "Aadhaar OTP · PIN",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Access verified PAN, Aadhaar, driving license, and RC documents.",
        badgeText = "DL",
        badgeBg = Color(0xFFEEF2FF),
        badgeFg = Color(0xFF4338CA)
    ),
    DirectoryAppSpec(
        domain = "parivahan.gov.in",
        name = "Parivahan",
        category = "Govt & Identity",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Check e-Challans, vehicle RC status, and PUC validity.",
        badgeText = "PV",
        badgeBg = Color(0xFFF0FDF4),
        badgeFg = Color(0xFF15803D)
    ),
    DirectoryAppSpec(
        domain = "phonepe.com",
        name = "PhonePe Bills",
        category = "Payments & Finance",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Check electricity, FASTag, broadband, and recurring utility bills.",
        badgeText = "PP",
        badgeBg = Color(0xFFF5F3FF),
        badgeFg = Color(0xFF6D28D9)
    ),
    DirectoryAppSpec(
        domain = "cred.club",
        name = "CRED",
        category = "Payments & Finance",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Monitor credit card due dates, statement totals, and rewards.",
        badgeText = "CR",
        badgeBg = Color(0xFFF4F4F5),
        badgeFg = Color(0xFF18181B)
    ),
    DirectoryAppSpec(
        domain = "airtel.in",
        name = "Airtel Thanks",
        category = "Mobility & Telecom",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Prepaid 5G recharges, fiber bill checks, and daily data usage.",
        badgeText = "AT",
        badgeBg = Color(0xFFFEF2F2),
        badgeFg = Color(0xFFDC2626)
    ),
    DirectoryAppSpec(
        domain = "jio.com",
        name = "MyJio",
        category = "Mobility & Telecom",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Manage JioFiber plans, mobile recharge packs, and validity alerts.",
        badgeText = "JO",
        badgeBg = Color(0xFFEFF6FF),
        badgeFg = Color(0xFF1D4ED8),
        localIconRes = R.drawable.img_logo_jio
    ),
    DirectoryAppSpec(
        domain = "bookmyshow.com",
        name = "BookMyShow",
        category = "Entertainment & OTT",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Find movie showtimes, concert drops, and seat availability.",
        badgeText = "BM",
        badgeBg = Color(0xFFFFF1F2),
        badgeFg = Color(0xFFE11D48)
    ),
    DirectoryAppSpec(
        domain = "1mg.com",
        name = "Tata 1mg",
        category = "Health & Wellness",
        authSubtitle = "Phone OTP",
        defaultMethod = AuthMethod.OTP_ONLY,
        description = "Reorder prescription medicines and book home diagnostic lab tests.",
        badgeText = "1M",
        badgeBg = Color(0xFFFFF7ED),
        badgeFg = Color(0xFFC2410C)
    )
)

private enum class ConnectionsSubTab {
    APP_DIRECTORY,
    ACTIVE_LOGINS
}

@Composable
fun ControlCenterScreen(
    logins: List<WebsiteLoginItem>,
    onSaveLogin: (
        domain: String,
        siteName: String,
        category: String,
        authMethod: AuthMethod,
        loginUrl: String,
        username: String,
        email: String,
        phone: String,
        password: String,
        notes: String
    ) -> Unit,
    onRevokeLogin: (String) -> Unit,
    onDeleteLogin: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    var activeSubTab by remember { mutableStateOf(ConnectionsSubTab.APP_DIRECTORY) }
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All Apps") }
    var editingItem by remember { mutableStateOf<WebsiteLoginItem?>(null) }
    var prefillSpec by remember { mutableStateOf<DirectoryAppSpec?>(null) }
    var showAddModal by remember { mutableStateOf(false) }

    val loginByDomain = remember(logins) {
        logins.associateBy { WindfaceGuardrails.normalizeBaseDomain(it.domain) }
    }

    val categoryList = remember {
        listOf("All Apps", "Connected") + INDIAN_APP_DIRECTORY.map { it.category }.distinct()
    }

    val filteredDirectory = remember(searchQuery, selectedCategory, loginByDomain) {
        val q = searchQuery.trim().lowercase()
        INDIAN_APP_DIRECTORY.filter { spec ->
            val saved = loginByDomain[spec.domain]
            val isConnected = saved != null && saved.loginStatus == LoginStatus.LOGGED_IN
            val catOk = when (selectedCategory) {
                "All Apps" -> true
                "Connected" -> isConnected
                else -> spec.category == selectedCategory
            }
            val queryOk = q.isBlank() ||
                spec.name.lowercase().contains(q) ||
                spec.domain.lowercase().contains(q) ||
                spec.category.lowercase().contains(q) ||
                spec.description.lowercase().contains(q)
            catOk && queryOk
        }.sortedByDescending { spec ->
            val saved = loginByDomain[spec.domain]
            saved != null && saved.loginStatus == LoginStatus.LOGGED_IN
        }
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .background(WindSurfaceWhite),
        contentPadding = PaddingValues(horizontal = 18.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Airy minimal header with inline actions
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Connections",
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
                        .clickable {
                            editingItem = null
                            prefillSpec = null
                            showAddModal = true
                        }
                        .testTag("control_add_login_button"),
                    shape = CircleShape,
                    color = Color(0xFF09090B)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 15.dp, vertical = 9.dp),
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
                            text = "Add",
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

        // Borderless Segmented Switcher
        item {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = CircleShape,
                color = Color(0xFFF3F3F5)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    SegmentedPillOption(
                        label = "App Directory",
                        selected = activeSubTab == ConnectionsSubTab.APP_DIRECTORY,
                        onClick = { activeSubTab = ConnectionsSubTab.APP_DIRECTORY },
                        tag = "connections_tab_directory",
                        modifier = Modifier.weight(1f)
                    )
                    SegmentedPillOption(
                        label = "Saved Logins",
                        selected = activeSubTab == ConnectionsSubTab.ACTIVE_LOGINS,
                        onClick = { activeSubTab = ConnectionsSubTab.ACTIVE_LOGINS },
                        tag = "connections_tab_logins",
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        if (activeSubTab == ConnectionsSubTab.APP_DIRECTORY) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    // Borderless Soft-Gray Capsule Search Bar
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
                                        text = "Search apps, trains, food, bills...",
                                        style = MaterialTheme.typography.bodyMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 15.sp
                                        ),
                                        color = Color(0xFFA1A1AA)
                                    )
                                }
                                BasicTextField(
                                    value = searchQuery,
                                    onValueChange = { searchQuery = it },
                                    singleLine = true,
                                    textStyle = MaterialTheme.typography.bodyMedium.copy(
                                        fontFamily = InterFontFamily,
                                        fontSize = 14.5.sp,
                                        color = Color(0xFF111113)
                                    ),
                                    cursorBrush = SolidColor(Color(0xFF111113)),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .testTag("connections_search_input")
                                )
                            }
                        }
                    }

                    // Category Pill Strip
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(categoryList) { cat ->
                            val count = when (cat) {
                                "All Apps" -> INDIAN_APP_DIRECTORY.size
                                "Connected" -> INDIAN_APP_DIRECTORY.count {
                                    loginByDomain[it.domain]?.loginStatus == LoginStatus.LOGGED_IN
                                }
                                else -> INDIAN_APP_DIRECTORY.count { it.category == cat }
                            }
                            val selected = selectedCategory == cat
                            Surface(
                                modifier = Modifier
                                    .height(38.dp)
                                    .clip(CircleShape)
                                    .clickable { selectedCategory = cat },
                                shape = CircleShape,
                                color = if (selected) Color(0xFF111113) else Color(0xFFF3F3F5)
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = cat,
                                        style = MaterialTheme.typography.labelLarge.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 13.5.sp,
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                                        ),
                                        color = if (selected) WindSurfaceWhite else Color(0xFF3F3F46)
                                    )
                                    Text(
                                        text = "$count",
                                        style = MaterialTheme.typography.labelMedium.copy(
                                            fontFamily = InterFontFamily,
                                            fontSize = 12.sp
                                        ),
                                        color = if (selected) Color(0xFFB4B4BD) else Color(0xFF8E8E98)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            items(filteredDirectory, key = { it.domain }) { spec ->
                val saved = loginByDomain[spec.domain]
                val isConnected = saved != null && saved.loginStatus == LoginStatus.LOGGED_IN
                DirectoryAppCard(
                    spec = spec,
                    isConnected = isConnected,
                    onClickAction = {
                        if (saved != null) {
                            editingItem = saved
                            prefillSpec = null
                        } else {
                            editingItem = null
                            prefillSpec = spec
                        }
                        showAddModal = true
                    }
                )
            }
        } else {
            if (logins.isEmpty()) {
                item {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(22.dp),
                        color = Color(0xFFF4F4F7)
                    ) {
                        Column(
                            modifier = Modifier.padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Surface(
                                modifier = Modifier.size(48.dp),
                                shape = CircleShape,
                                color = WindSurfaceWhite
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = Icons.Default.Key,
                                        contentDescription = null,
                                        tint = Color(0xFF09090B),
                                        modifier = Modifier.size(21.dp)
                                    )
                                }
                            }
                            Text(
                                text = "No saved website logins yet",
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Color(0xFF111113)
                            )
                            Text(
                                text = "Connect an app from the directory or tap + Add login to save Fixed Password or OTP-Only credentials.",
                                style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                                color = Color(0xFF71717A)
                            )
                        }
                    }
                }
            } else {
                items(logins, key = { it.domain }) { item ->
                    WebsiteLoginCard(
                        item = item,
                        onEdit = {
                            editingItem = item
                            prefillSpec = null
                            showAddModal = true
                        },
                        onRevoke = { onRevokeLogin(item.domain) },
                        onDelete = { onDeleteLogin(item.domain) }
                    )
                }
            }
        }

        item { Spacer(Modifier.height(12.dp)) }
    }

    if (showAddModal) {
        AddOrEditLoginDialog(
            initial = editingItem,
            prefill = prefillSpec,
            onDismiss = { showAddModal = false },
            onSave = { domain, siteName, category, method, url, user, email, phone, pass, notes ->
                showAddModal = false
                onSaveLogin(domain, siteName, category, method, url, user, email, phone, pass, notes)
            }
        )
    }
}

@Composable
private fun SegmentedPillOption(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    tag: String,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .height(40.dp)
            .clip(CircleShape)
            .clickable(onClick = onClick)
            .testTag(tag),
        shape = CircleShape,
        color = if (selected) WindSurfaceWhite else Color.Transparent,
        shadowElevation = if (selected) 1.dp else 0.dp
    ) {
        Box(
            modifier = Modifier.padding(horizontal = 14.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 14.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium
                ),
                color = if (selected) Color(0xFF09090B) else Color(0xFF71717A),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun DirectoryAppCard(
    spec: DirectoryAppSpec,
    isConnected: Boolean,
    onClickAction: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp))
            .clickable(onClick = onClickAction),
        shape = RoundedCornerShape(22.dp),
        color = Color(0xFFF4F4F7)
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
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    DirectoryAppBrandIcon(spec = spec)

                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text(
                                text = spec.name,
                                style = MaterialTheme.typography.titleMedium.copy(
                                    fontFamily = InterFontFamily,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.SemiBold
                                ),
                                color = Color(0xFF09090B),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (isConnected) {
                                Box(
                                    modifier = Modifier
                                        .size(7.dp)
                                        .clip(CircleShape)
                                        .background(Color(0xFF10B981))
                                )
                            }
                        }
                        Text(
                            text = "${spec.category} · ${spec.authSubtitle}",
                            style = MaterialTheme.typography.bodySmall.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 12.5.sp
                            ),
                            color = Color(0xFF8E8E98),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Spacer(Modifier.width(8.dp))

                Surface(
                    modifier = Modifier
                        .height(36.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onClickAction),
                    shape = CircleShape,
                    color = if (isConnected) Color(0xFFDCFCE7) else Color(0xFF09090B)
                ) {
                    Box(
                        modifier = Modifier.padding(horizontal = 15.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = if (isConnected) "Connected" else "Connect",
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.SemiBold
                            ),
                            color = if (isConnected) Color(0xFF047857) else WindSurfaceWhite
                        )
                    }
                }
            }

            Text(
                text = spec.description,
                style = MaterialTheme.typography.bodyMedium.copy(
                    fontFamily = InterFontFamily,
                    fontSize = 13.5.sp,
                    lineHeight = 19.sp
                ),
                color = Color(0xFF6E6E77),
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
private fun DirectoryAppBrandIcon(
    spec: DirectoryAppSpec,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val faviconUrl = remember(spec.domain) {
        "https://www.google.com/s2/favicons?domain=${spec.domain}&sz=128"
    }
    var iconLoaded by remember(faviconUrl) { mutableStateOf(false) }

    Surface(
        modifier = modifier.size(44.dp),
        shape = RoundedCornerShape(14.dp),
        color = WindSurfaceWhite,
        border = BorderStroke(0.75.dp, Color(0xFFEAEAF0))
    ) {
        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.Center
        ) {
            if (spec.localIconRes != null) {
                Image(
                    painter = painterResource(id = spec.localIconRes),
                    contentDescription = "${spec.name} logo",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(6.dp)
                        .clip(RoundedCornerShape(8.dp))
                )
            } else {
                if (!iconLoaded) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(4.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(spec.badgeBg),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = spec.badgeText,
                            style = MaterialTheme.typography.labelLarge.copy(
                                fontFamily = InterFontFamily,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            color = spec.badgeFg
                        )
                    }
                }
                AsyncImage(
                    model = ImageRequest.Builder(context)
                        .data(faviconUrl)
                        .crossfade(true)
                        .build(),
                    contentDescription = "${spec.name} icon",
                    contentScale = ContentScale.Fit,
                    onSuccess = { iconLoaded = true },
                    onError = { iconLoaded = false },
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(7.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .alpha(if (iconLoaded) 1f else 0f)
                )
            }
        }
    }
}

@Composable
private fun WebsiteLoginCard(
    item: WebsiteLoginItem,
    onEdit: () -> Unit,
    onRevoke: () -> Unit,
    onDelete: () -> Unit
) {
    var showPassword by remember { mutableStateOf(false) }
    val isRevoked = item.loginStatus == LoginStatus.REVOKED
    val normalizedDomain = remember(item.domain) { WindfaceGuardrails.normalizeBaseDomain(item.domain) }
    val matchingSpec = remember(normalizedDomain, item.siteName) {
        INDIAN_APP_DIRECTORY.firstOrNull { it.domain == normalizedDomain } ?: DirectoryAppSpec(
            domain = normalizedDomain.ifBlank { item.domain },
            name = item.siteName.ifBlank { item.domain },
            category = item.category,
            authSubtitle = item.authMethod.displayLabel,
            defaultMethod = item.authMethod,
            description = "",
            badgeText = item.siteName.ifBlank { item.domain }.take(2).uppercase(),
            badgeBg = Color(0xFFF3F3F5),
            badgeFg = Color(0xFF27272A)
        )
    }

    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(22.dp),
        color = Color(0xFFF4F4F7)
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
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    DirectoryAppBrandIcon(spec = matchingSpec)
                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = item.siteName.ifBlank { item.domain },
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
                            text = "${item.domain} · ${item.authMethod.displayLabel}",
                            style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                            color = Color(0xFF8E8E98),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Spacer(Modifier.width(8.dp))

                Surface(
                    shape = CircleShape,
                    color = when (item.loginStatus) {
                        LoginStatus.LOGGED_IN -> Color(0xFFDCFCE7)
                        LoginStatus.REVOKED -> Color(0xFFFFE4E6)
                        LoginStatus.LOGGED_OUT -> WindSurfaceWhite
                    }
                ) {
                    Text(
                        text = item.loginStatus.displayLabel,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontFamily = InterFontFamily,
                            fontWeight = FontWeight.SemiBold
                        ),
                        color = when (item.loginStatus) {
                            LoginStatus.LOGGED_IN -> Color(0xFF047857)
                            LoginStatus.REVOKED -> Color(0xFFE11D48)
                            LoginStatus.LOGGED_OUT -> Color(0xFF52525B)
                        },
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp)
                    )
                }
            }

            val accountHint = item.email.ifBlank { item.phone.ifBlank { item.username } }
            if (accountHint.isNotBlank()) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = WindSurfaceWhite
                ) {
                    Text(
                        text = accountHint,
                        style = MaterialTheme.typography.bodySmall.copy(
                            fontFamily = InterFontFamily,
                            fontWeight = FontWeight.Medium
                        ),
                        color = Color(0xFF27272A),
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp)
                    )
                }
            }

            if (item.hasPassword && item.password.isNotBlank()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = if (showPassword) "Password: ${item.password}" else "Password: ••••••••",
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = InterFontFamily),
                        color = Color(0xFF52525B)
                    )
                    IconButton(onClick = { showPassword = !showPassword }, modifier = Modifier.size(40.dp)) {
                        Icon(
                            imageVector = if (showPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                            contentDescription = "Toggle password visibility",
                            tint = Color(0xFF71717A),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    modifier = Modifier
                        .weight(1f)
                        .height(40.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onEdit),
                    shape = CircleShape,
                    color = WindSurfaceWhite
                ) {
                    Row(
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(WindfaceIcons.SidebarEdit, contentDescription = null, tint = Color(0xFF09090B), modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = "Edit",
                            style = MaterialTheme.typography.labelLarge.copy(fontFamily = InterFontFamily),
                            color = Color(0xFF09090B)
                        )
                    }
                }

                if (!isRevoked) {
                    Surface(
                        modifier = Modifier
                            .weight(1f)
                            .height(40.dp)
                            .clip(CircleShape)
                            .clickable(onClick = onRevoke),
                        shape = CircleShape,
                        color = Color(0xFFFFE4E6)
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Block, contentDescription = null, tint = Color(0xFFE11D48), modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = "Revoke",
                                style = MaterialTheme.typography.labelLarge.copy(fontFamily = InterFontFamily),
                                color = Color(0xFFE11D48)
                            )
                        }
                    }
                }

                Surface(
                    modifier = Modifier
                        .size(40.dp)
                        .clip(CircleShape)
                        .clickable(onClick = onDelete),
                    shape = CircleShape,
                    color = WindSurfaceWhite
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = WindfaceIcons.SidebarTrash,
                            contentDescription = "Delete login",
                            tint = Color(0xFF71717A),
                            modifier = Modifier.size(17.dp)
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun AddOrEditLoginDialog(
    initial: WebsiteLoginItem?,
    prefill: DirectoryAppSpec?,
    onDismiss: () -> Unit,
    onSave: (String, String, String, AuthMethod, String, String, String, String, String, String) -> Unit
) {
    var domain by remember { mutableStateOf(initial?.domain ?: prefill?.domain.orEmpty()) }
    var siteName by remember { mutableStateOf(initial?.siteName ?: prefill?.name.orEmpty()) }
    var category by remember { mutableStateOf(initial?.category ?: prefill?.category ?: "Website Login") }
    var method by remember { mutableStateOf(initial?.authMethod ?: prefill?.defaultMethod ?: AuthMethod.PASSWORD) }
    var loginUrl by remember { mutableStateOf(initial?.loginUrl ?: prefill?.domain?.let { "https://$it" }.orEmpty()) }
    var username by remember { mutableStateOf(initial?.username.orEmpty()) }
    var email by remember { mutableStateOf(initial?.email.orEmpty()) }
    var phone by remember { mutableStateOf(initial?.phone.orEmpty()) }
    var password by remember { mutableStateOf(initial?.password.orEmpty()) }
    var notes by remember { mutableStateOf(initial?.notes.orEmpty()) }

    val otpBlockedWarning = method == AuthMethod.PASSWORD && WindfaceGuardrails.isOtpLikePassword(password)

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = WindSurfaceWhite,
        shape = RoundedCornerShape(24.dp),
        title = {
            Text(
                text = if (initial == null) "Connect ${siteName.ifBlank { "Website" }}" else "Edit ${siteName.ifBlank { domain }}",
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = InterFontFamily)
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = domain,
                    onValueChange = { domain = it },
                    label = { Text("Domain (e.g. irctc.co.in)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().testTag("login_dialog_domain")
                )
                OutlinedTextField(
                    value = siteName,
                    onValueChange = { siteName = it },
                    label = { Text("Site Name") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = method == AuthMethod.PASSWORD,
                        onClick = { method = AuthMethod.PASSWORD },
                        label = { Text("Fixed Password") }
                    )
                    FilterChip(
                        selected = method == AuthMethod.OTP_ONLY,
                        onClick = {
                            method = AuthMethod.OTP_ONLY
                            password = ""
                        },
                        label = { Text("OTP Only") }
                    )
                }
                OutlinedTextField(
                    value = phone,
                    onValueChange = { phone = it },
                    label = { Text("Phone Number") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("Email") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = username,
                    onValueChange = { username = it },
                    label = { Text("Username / User ID") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
                if (method == AuthMethod.PASSWORD) {
                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Fixed Password") },
                        visualTransformation = PasswordVisualTransformation(),
                        isError = otpBlockedWarning,
                        supportingText = if (otpBlockedWarning) {
                            { Text("4–8 digit OTP codes cannot be saved as fixed passwords.") }
                        } else null,
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth().testTag("login_dialog_password")
                    )
                }
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it },
                    label = { Text("Notes (optional)") },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    onSave(domain, siteName, category, method, loginUrl, username, email, phone, password, notes)
                },
                enabled = domain.isNotBlank(),
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF111113), contentColor = WindSurfaceWhite),
                modifier = Modifier.testTag("login_dialog_save")
            ) {
                Text("Save")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel", color = Color(0xFF52525B)) }
        }
    )
}
