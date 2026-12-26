export interface KotlinKitFile {
  id: string;
  fileName: string;
  targetPath: string;
  language: 'kotlin' | 'toml';
  descriptionFa: string;
  descriptionEn: string;
  code: string;
}

export function buildKotlinIntegrationKit(baseUrl: string): KotlinKitFile[] {
  return [
    {
      id: 'libs_versions',
      fileName: 'libs.versions.toml',
      targetPath: 'gradle/libs.versions.toml',
      language: 'toml',
      descriptionFa: 'وابستگی‌های نسخه کاتلین، Jetpack Compose، Hilt، Room، Retrofit، Lottie و DataStore',
      descriptionEn: 'Version catalog for Kotlin, Jetpack Compose, Hilt, Room, Retrofit, Lottie, and DataStore',
      code: `[versions]
agp = "8.7.3"
kotlin = "2.1.0"
composeBom = "2025.02.00"
hilt = "2.55"
room = "2.6.1"
retrofit = "2.11.0"
okhttp = "4.12.0"
kotlinxSerialization = "1.8.0"
lottieCompose = "6.6.2"
workManager = "2.10.0"
datastore = "1.1.3"
navigationCompose = "2.8.8"
securityCrypto = "1.1.0-alpha06"

[libraries]
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-navigation-compose = { group = "androidx.navigation", name = "navigation-compose", version.ref = "navigationCompose" }
hilt-android = { group = "com.google.dagger", name = "hilt-android", version.ref = "hilt" }
hilt-compiler = { group = "com.google.dagger", name = "hilt-compiler", version.ref = "hilt" }
room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }
retrofit-core = { group = "com.squareup.retrofit2", name = "retrofit", version.ref = "retrofit" }
retrofit-kotlinx-serialization = { group = "com.squareup.retrofit2", name = "converter-kotlinx-serialization", version.ref = "retrofit" }
okhttp-logging = { group = "com.squareup.okhttp3", name = "logging-interceptor", version.ref = "okhttp" }
kotlinx-serialization-json = { group = "org.jetbrains.kotlinx", name = "kotlinx-serialization-json", version.ref = "kotlinxSerialization" }
lottie-compose = { group = "com.airbnb.android", name = "lottie-compose", version.ref = "lottieCompose" }
work-runtime-ktx = { group = "androidx.work", name = "work-runtime-ktx", version.ref = "workManager" }
datastore-preferences = { group = "androidx.datastore", name = "datastore-preferences", version.ref = "datastore" }
androidx-security-crypto = { group = "androidx.security", name = "security-crypto", version.ref = "securityCrypto" }`,
    },
    {
      id: 'models',
      fileName: 'CurriculumModels.kt',
      targetPath: 'app/src/main/java/ir/codeland/app/data/remote/model/CurriculumModels.kt',
      language: 'kotlin',
      descriptionFa: 'مدل‌های کامل Schema v5 برای Kotlinx Serialization منطبق با API و assets/curriculum.json',
      descriptionEn: 'Complete Schema v5 Kotlinx Serialization models matching both the REST API and offline assets/curriculum.json',
      code: `package ir.codeland.app.data.remote.model

import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonClassDiscriminator

@OptIn(ExperimentalSerializationApi::class)
val CodeLandJson: Json = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    classDiscriminator = "kind"
}

@Serializable
data class CurriculumBundleDto(
    val schemaVersion: Int = 5,
    val exportedAt: String = "",
    val instagramHandle: String = "@codeland.ir",
    val unitGuidebooks: List<UnitGuidebookDto> = emptyList(),
    val regions: List<RegionWithLevelsDto> = emptyList(),
    val dailyTips: List<DailyTipDto> = emptyList(),
    val dailyChallenges: List<DailyChallengeDto> = emptyList()
)

@Serializable
data class UnitGuidebookDto(
    val unitNumber: Int,
    val regionId: String,
    val titleFa: String,
    val subtitleFa: String,
    val bgClass: String = "",
    val borderClass: String = "",
    val guidebookSummaryFa: String,
    val guidebookBulletsFa: List<String> = emptyList()
)

@Serializable
data class RegionWithLevelsDto(
    val id: String,
    val orderIndex: Int,
    val titleFa: String,
    val titleEn: String,
    val subtitleFa: String,
    val descriptionFa: String,
    val accentHex: String,
    val mapNodeKey: String,
    val isPremium: Boolean = false,
    val requiredSku: String? = null,
    val levelCount: Int? = null,
    val levels: List<LevelDto> = emptyList()
)

@Serializable
data class LevelDto(
    val id: String,
    val regionId: String,
    val orderIndex: Int,
    val contentVersion: Int = 5,
    val isCapstone: Boolean = false,
    val difficulty: String? = null, // "easy" | "medium" | "hard"
    val unitNumber: Int? = null,
    val unitTitleFa: String? = null,
    val nodeType: String? = null, // "lesson" | "milestone"
    val prerequisiteLevelIds: List<String> = emptyList(),
    val whyLearnFa: String? = null,
    val unlocksNextFa: String? = null,
    val regionTitleFa: String? = null,
    val status: String? = null, // "completed" | "active" | "locked"
    val prerequisitesMet: Boolean? = null,
    val titleFa: String,
    val titleEn: String,
    val xpReward: Int,
    val estimatedMinutes: Int,
    val lesson: LessonDto,
    val interactiveExercises: List<InteractiveExerciseDto> = emptyList(),
    val questions: List<QuizQuestionDto> = emptyList()
)

@Serializable
data class VisualDiagramNodeDto(
    val id: String,
    val labelFa: String,
    val detailFa: String,
    val codeSample: String? = null
)

@Serializable
data class VisualDiagramDto(
    val type: String,
    val titleFa: String,
    val summaryFa: String,
    val nodes: List<VisualDiagramNodeDto> = emptyList()
)

@Serializable
data class CodeLineAnnotationDto(
    val line: Int,
    val noteFa: String
)

@Serializable
data class LessonDto(
    val titleFa: String,
    val titleEn: String,
    val summaryFa: String,
    val bodyFa: String,
    val keyTakeawayFa: String,
    val codeLanguage: String,
    val codeSnippet: String,
    val commonMistakeTitleFa: String? = null,
    val commonMistakeExplainFa: String? = null,
    val liveSandboxHtml: String? = null,
    val mentalModelKey: String? = null,
    val visualDiagram: VisualDiagramDto? = null,
    val codeAnnotationsFa: List<CodeLineAnnotationDto> = emptyList(),
    val simulatedOutput: List<String> = emptyList(),
    val capstoneTitleFa: String? = null,
    val capstoneBriefFa: String? = null,
    val capstoneStarterCode: String? = null,
    val capstoneChecklistFa: List<String> = emptyList()
)

@OptIn(ExperimentalSerializationApi::class)
@Serializable
@JsonClassDiscriminator("kind")
sealed interface InteractiveExerciseDto {
    val id: String
    val exerciseType: String?
    val difficulty: String
    val conceptId: String
    val conceptTitleFa: String
    val promptFa: String
    val hintFa: String
    val hintsFa: List<String>
    val codeLanguage: String
    val successExplanationFa: String
    val repairQuestionFa: String
    val repairOptionsFa: List<String>
    val repairCorrectIndex: Int
    val simplerExampleCode: String

    @Serializable
    @SerialName("predict_output")
    data class PredictOutput(
        override val id: String,
        override val exerciseType: String? = "predict_output",
        override val difficulty: String,
        override val conceptId: String,
        override val conceptTitleFa: String,
        override val promptFa: String,
        override val hintFa: String,
        override val hintsFa: List<String> = emptyList(),
        override val codeLanguage: String,
        val code: String,
        val options: List<ExerciseOptionDto>,
        val correctIndex: Int,
        override val successExplanationFa: String,
        override val repairQuestionFa: String,
        override val repairOptionsFa: List<String>,
        override val repairCorrectIndex: Int,
        override val simplerExampleCode: String
    ) : InteractiveExerciseDto

    @Serializable
    @SerialName("find_bug")
    data class FindBug(
        override val id: String,
        override val exerciseType: String? = "find_bug",
        override val difficulty: String,
        override val conceptId: String,
        override val conceptTitleFa: String,
        override val promptFa: String,
        override val hintFa: String,
        override val hintsFa: List<String> = emptyList(),
        override val codeLanguage: String,
        val lines: List<String>,
        val bugLineIndex: Int,
        val lineFeedbackFa: List<String> = emptyList(),
        val fixedLine: String,
        override val successExplanationFa: String,
        override val repairQuestionFa: String,
        override val repairOptionsFa: List<String>,
        override val repairCorrectIndex: Int,
        override val simplerExampleCode: String
    ) : InteractiveExerciseDto

    @Serializable
    @SerialName("fill_blank")
    data class FillBlank(
        override val id: String,
        override val exerciseType: String? = "fill_blank",
        override val difficulty: String,
        override val conceptId: String,
        override val conceptTitleFa: String,
        override val promptFa: String,
        override val hintFa: String,
        override val hintsFa: List<String> = emptyList(),
        override val codeLanguage: String,
        val beforeBlank: String,
        val afterBlank: String,
        val tokens: List<String>,
        val correctToken: String,
        val acceptableTokens: List<String> = emptyList(),
        val allowTypedInput: Boolean = false,
        val tokenMisconceptions: Map<String, String> = emptyMap(),
        override val successExplanationFa: String,
        override val repairQuestionFa: String,
        override val repairOptionsFa: List<String>,
        override val repairCorrectIndex: Int,
        override val simplerExampleCode: String
    ) : InteractiveExerciseDto

    @Serializable
    @SerialName("order_lines")
    data class OrderLines(
        override val id: String,
        override val exerciseType: String? = "order_lines",
        override val difficulty: String,
        override val conceptId: String,
        override val conceptTitleFa: String,
        override val promptFa: String,
        override val hintFa: String,
        override val hintsFa: List<String> = emptyList(),
        override val codeLanguage: String,
        val correctOrder: List<String>,
        val acceptableOrders: List<List<String>> = emptyList(),
        val orderMisconceptionFa: String? = null,
        val initialScrambled: List<String>,
        override val successExplanationFa: String,
        override val repairQuestionFa: String,
        override val repairOptionsFa: List<String>,
        override val repairCorrectIndex: Int,
        override val simplerExampleCode: String
    ) : InteractiveExerciseDto

    @Serializable
    @SerialName("sandbox")
    data class Sandbox(
        override val id: String,
        override val exerciseType: String? = "sandbox",
        override val difficulty: String,
        override val conceptId: String,
        override val conceptTitleFa: String,
        override val promptFa: String,
        override val hintFa: String,
        override val hintsFa: List<String> = emptyList(),
        override val codeLanguage: String,
        val previewMode: String, // "html_css" | "react" | "kotlin" | "js" | "git"
        val starterCode: String,
        val solutionCode: String,
        val expectedOutput: String,
        val assertions: List<String> = emptyList(),
        val misconceptionFa: String? = null,
        override val successExplanationFa: String,
        override val repairQuestionFa: String,
        override val repairOptionsFa: List<String>,
        override val repairCorrectIndex: Int,
        override val simplerExampleCode: String
    ) : InteractiveExerciseDto
}

@Serializable
data class ExerciseOptionDto(
    val label: String,
    val isCode: Boolean = false,
    val misconceptionFa: String? = null
)

@Serializable
data class QuizQuestionDto(
    val id: String,
    val questionFa: String,
    val questionEn: String? = null,
    val optionsFa: List<String>,
    val optionsEn: List<String>? = null,
    val correctIndex: Int,
    val explanationFa: String,
    val hintFa: String
)

@Serializable
data class DailyTipDto(
    val id: String,
    val titleFa: String,
    val tipFa: String,
    val codeLanguage: String,
    val codeSnippet: String,
    val shareCaptionFa: String
)

@Serializable
data class DailyChallengeDto(
    val id: String,
    val regionId: String,
    val xpBonus: Int,
    val questionFa: String,
    val codeSnippet: String,
    val codeLanguage: String,
    val optionsFa: List<String>,
    val correctIndex: Int,
    val explanationFa: String
)

@Serializable
data class ConceptCatalogItemDto(
    val id: String,
    val titleFa: String,
    val regionId: String,
    val regionTitleFa: String,
    val quickCheckPromptFa: String,
    val quickCheckCode: String,
    val quickCheckLanguage: String,
    val quickCheckOptionsFa: List<String>,
    val quickCheckCorrectIndex: Int,
    val quickCheckExplanationFa: String
)`,
    },
    {
      id: 'api_service',
      fileName: 'CodeLandApiService.kt',
      targetPath: 'app/src/main/java/ir/codeland/app/data/remote/CodeLandApiService.kt',
      language: 'kotlin',
      descriptionFa: 'اینترفیس کامل Retrofit همراه با Bearer AuthInterceptor و DTOهای دقیق Schema v5',
      descriptionEn: 'Complete Retrofit API interface, Bearer AuthInterceptor, and exact Schema v5 DTOs',
      code: `package ir.codeland.app.data.remote

import ir.codeland.app.data.remote.model.ConceptCatalogItemDto
import ir.codeland.app.data.remote.model.CurriculumBundleDto
import ir.codeland.app.data.remote.model.DailyChallengeDto
import ir.codeland.app.data.remote.model.DailyTipDto
import ir.codeland.app.data.remote.model.LevelDto
import ir.codeland.app.data.remote.model.RegionWithLevelsDto
import ir.codeland.app.data.remote.model.UnitGuidebookDto
import kotlinx.serialization.Serializable
import okhttp3.Interceptor
import okhttp3.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

// Root Base URL for Retrofit (paths already begin with api/v1/):
// "${baseUrl.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '')}/"

/**
 * Attaches "Authorization: Bearer <token>" to all authenticated API calls.
 * Wire tokenProvider to CodeLandKeystoreTokenStore::getBearerToken.
 */
class CodeLandAuthInterceptor(
    private val tokenProvider: () -> String?
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val token = tokenProvider()?.trim().orEmpty()
        if (token.isEmpty()) return chain.proceed(original)
        val authed = original.newBuilder()
            .header("Authorization", "Bearer $token")
            .build()
        return chain.proceed(authed)
    }
}

interface CodeLandApiService {

    // Auth & Session
    @POST("api/v1/auth/register")
    suspend fun register(@Body request: RegisterRequestDto): AuthResponseDto

    @POST("api/v1/auth/login")
    suspend fun login(@Body request: LoginRequestDto): AuthResponseDto

    @POST("api/v1/auth/refresh")
    suspend fun refreshToken(): RefreshTokenResponseDto

    @POST("api/v1/auth/logout")
    suspend fun logout(): OkResponseDto

    @GET("api/v1/auth/me")
    suspend fun getMe(): UserWrapperDto

    @POST("api/v1/users/session")
    suspend fun createOrResumeSession(
        @Body request: SessionRequestDto
    ): UserSessionResponseDto

    @POST("api/v1/users/session/recovery/bind")
    suspend fun bindGuestRecovery(
        @Body request: BindGuestRecoveryRequestDto = BindGuestRecoveryRequestDto()
    ): BindGuestRecoveryResponseDto

    @GET("api/v1/users/{userId}")
    suspend fun getUserProfile(@Path("userId") userId: String): UserWrapperDto

    @PATCH("api/v1/users/{userId}/settings")
    suspend fun updateUserSettings(
        @Path("userId") userId: String,
        @Body request: UpdateSettingsRequestDto
    ): UserWrapperDto

    // Config & Curriculum
    @GET("api/v1/config")
    suspend fun fetchRemoteConfig(): RemoteConfigDto

    @GET("api/v1/curriculum")
    suspend fun fetchCurriculum(
        @Query("regionId") regionId: String? = null
    ): CurriculumBundleDto

    @GET("api/v1/daily")
    suspend fun fetchDaily(): DailyResponseDto

    // Progress, Daily Challenge, Share & IAP
    @POST("api/v1/progress/complete-level")
    suspend fun submitLevelCompletion(
        @Body request: CompleteLevelRequestDto
    ): CompleteLevelResponseDto

    @POST("api/v1/progress/daily-challenge")
    suspend fun submitDailyChallenge(
        @Body request: DailyChallengeSubmitRequestDto
    ): DailyChallengeSubmitResponseDto

    @POST("api/v1/share/track")
    suspend fun trackShare(
        @Body request: ShareTrackRequestDto
    ): ShareTrackResponseDto

    @POST("api/v1/iap/verify")
    suspend fun verifyPurchase(
        @Body request: VerifyIapRequestDto
    ): VerifyIapResponseDto

    @POST("api/v1/payments/create")
    suspend fun createPaymentOrder(
        @Body request: CreatePaymentRequestDto
    ): CreatePaymentResponseDto

    @POST("api/v1/payments/verify")
    suspend fun verifyPaymentOrder(
        @Body request: VerifyPaymentRequestDto
    ): VerifyPaymentResponseDto

    @GET("api/v1/payments/{orderId}")
    suspend fun getPaymentOrder(
        @Path("orderId") orderId: String
    ): PaymentOrderStatusResponseDto

    @GET("api/v1/leaderboard")
    suspend fun fetchLeaderboard(
        @Query("limit") limit: Int = 20
    ): LeaderboardResponseDto

    // Matomo Server-Side Analytics
    @POST("api/v1/analytics/track")
    suspend fun trackMatomoEvent(
        @Body request: MatomoTrackRequestDto
    ): MatomoTrackResponseDto

    // Duolingo-Style Learning Engine
    @GET("api/v1/learning/path")
    suspend fun fetchLearningPath(): LearningPathResponseDto

    @POST("api/v1/learning/exercise-attempt")
    suspend fun submitExerciseAttempt(
        @Body request: ExerciseAttemptRequestDto
    ): ExerciseAttemptResponseDto

    @POST("api/v1/learning/complete-lesson")
    suspend fun completeInteractiveLesson(
        @Body request: CompleteInteractiveLessonRequestDto
    ): CompleteInteractiveLessonResponseDto

    @GET("api/v1/learning/review-center")
    suspend fun fetchReviewCenter(): LearningReviewCenterResponseDto

    @POST("api/v1/learning/mistakes/{mistakeId}/repair")
    suspend fun repairMistake(
        @Path("mistakeId") mistakeId: String,
        @Body request: RepairMistakeRequestDto
    ): RepairMistakeResponseDto

    @POST("api/v1/learning/srs/{conceptId}/review")
    suspend fun submitSrsReview(
        @Path("conceptId") conceptId: String,
        @Body request: SrsReviewRequestDto
    ): SrsReviewResponseDto

    @PATCH("api/v1/learning/goals")
    suspend fun updateLearningGoals(
        @Body request: UpdateGoalsRequestDto
    ): UpdateGoalsResponseDto
}

@Serializable
data class OkResponseDto(val ok: Boolean, val message: String? = null)

@Serializable
data class RegisterRequestDto(
    val email: String,
    val password: String,
    val displayName: String? = null,
    val deviceId: String? = null,
    val recoveryToken: String? = null
)

@Serializable
data class LoginRequestDto(
    val email: String,
    val password: String
)

@Serializable
data class AuthResponseDto(
    val token: String,
    val tokenType: String = "Bearer",
    val expiresAt: String,
    val user: UserProfileDto
)

@Serializable
data class RefreshTokenResponseDto(
    val token: String,
    val tokenType: String = "Bearer",
    val expiresAt: String
)

@Serializable
data class SessionRequestDto(
    val deviceId: String,
    val displayName: String? = null,
    val recoveryToken: String? = null,
    val bindRecovery: Boolean? = null
)

@Serializable
data class UserSessionResponseDto(
    val created: Boolean,
    val recoveryToken: String? = null,
    val recoveryBound: Boolean = false,
    val recoveryMode: String = "compatible",
    val token: String,
    val tokenType: String = "Bearer",
    val expiresAt: String,
    val user: UserProfileDto
)

@Serializable
data class BindGuestRecoveryRequestDto(
    val rotate: Boolean = false
)

@Serializable
data class BindGuestRecoveryResponseDto(
    val ok: Boolean,
    val recoveryBound: Boolean = true,
    val recoveryMode: String = "strict",
    val recoveryToken: String? = null,
    val user: UserProfileDto
)

@Serializable
data class ConceptMasterySummaryDto(
    val conceptId: String,
    val titleFa: String,
    val regionId: String,
    val regionTitleFa: String,
    val masteryPercent: Int,
    val attemptsCount: Int = 0,
    val correctCount: Int = 0,
    val mistakesCount: Int = 0,
    val unrepairedMistakesCount: Int = 0,
    val dueForReview: Boolean = false,
    val practiced: Boolean = false
)

@Serializable
data class RecommendedDrillDto(
    val conceptId: String,
    val conceptTitleFa: String,
    val regionId: String,
    val regionTitleFa: String,
    val masteryPercent: Int,
    val reasonFa: String,
    val quickCheckPromptFa: String,
    val quickCheckCode: String,
    val quickCheckLanguage: String,
    val quickCheckOptionsFa: List<String>,
    val quickCheckCorrectIndex: Int,
    val quickCheckExplanationFa: String,
    val suggestedLevelId: String? = null,
    val suggestedExerciseId: String? = null
)

@Serializable
data class UserWrapperDto(
    val ok: Boolean = true,
    val user: UserProfileDto,
    val conceptMastery: List<ConceptMasterySummaryDto> = emptyList(),
    val recommendedDrill: RecommendedDrillDto? = null
)

@Serializable
data class LevelTitleDto(
    val rank: Int,
    val minXp: Int,
    val titleFa: String,
    val titleEn: String
)

@Serializable
data class UserEntitlementsDto(
    val adFree: Boolean = false,
    val premiumRegionsUnlocked: Boolean = false,
    val isPro: Boolean = false,
    val proExpiresAt: String? = null,
    val unlimitedHearts: Boolean = false
)

@Serializable
data class UserSettingsDto(
    val theme: String = "dark",
    val language: String = "fa",
    val dailyReminderEnabled: Boolean = true,
    val reminderHour: Int = 20,
    val reminderMinute: Int = 0
)

@Serializable
data class DailyQuestDto(
    val id: String,
    val titleFa: String,
    val target: Int,
    val progress: Int,
    val xpReward: Int,
    val claimed: Boolean
)

@Serializable
data class StoredMistakeDto(
    val id: String,
    val levelId: String,
    val exerciseId: String,
    val conceptId: String,
    val conceptTitleFa: String,
    val regionTitleFa: String,
    val codeLanguage: String,
    val yourAnswerLabel: String,
    val correctAnswerLabel: String,
    val misconceptionFa: String,
    val simplerExampleCode: String,
    val repairQuestionFa: String,
    val repairOptionsFa: List<String>,
    val repairCorrectIndex: Int,
    val repaired: Boolean,
    val createdAt: String
)

@Serializable
data class StoredSrsConceptDto(
    val conceptId: String,
    val masteryPercent: Int,
    val intervalDays: Int,
    val stageIndex: Int,
    val dueDateTehran: String,
    val mistakesCount: Int,
    val lastReviewedDateTehran: String? = null
)

@Serializable
data class UserLearningStateDto(
    val hearts: Int = 5,
    val maxHearts: Int = 5,
    val dailyXpGoal: Int = 50,
    val dailyXpToday: Int = 0,
    val dailyXpDateTehran: String = "",
    val streakFreezes: Int = 1,
    val activeDatesTehran: List<String> = emptyList(),
    val dailyQuests: List<DailyQuestDto> = emptyList(),
    val mistakes: List<StoredMistakeDto> = emptyList(),
    val srsConcepts: Map<String, StoredSrsConceptDto> = emptyMap(),
    val completedExerciseIds: List<String> = emptyList()
)

@Serializable
data class UserProfileDto(
    val userId: String,
    val deviceId: String = "",
    val email: String? = null,
    val displayName: String,
    val xp: Int,
    val streakDays: Int,
    val bestStreakDays: Int = 0,
    val lastActiveDateTehran: String? = null,
    val completedLevelIds: List<String> = emptyList(),
    val unlockedRegionIds: List<String> = emptyList(),
    val unlockedBadgeIds: List<String> = emptyList(),
    val completedDailyChallengeDates: List<String> = emptyList(),
    val levelsCompletedSinceInterstitial: Int = 0,
    val shareCount: Int = 0,
    val entitlements: UserEntitlementsDto = UserEntitlementsDto(),
    val settings: UserSettingsDto = UserSettingsDto(),
    val learningState: UserLearningStateDto? = null,
    val levelTitle: LevelTitleDto? = null,
    val createdAt: String = "",
    val updatedAt: String = ""
)

@Serializable
data class UpdateSettingsRequestDto(
    val displayName: String? = null,
    val theme: String? = null,
    val language: String? = null,
    val dailyReminderEnabled: Boolean? = null,
    val reminderHour: Int? = null,
    val reminderMinute: Int? = null
)

@Serializable
data class RemoteConfigDto(
    val schemaVersion: Int,
    val instagramHandle: String,
    val instagramUrl: String,
    val packageName: String,
    val unitGuidebooks: List<UnitGuidebookDto> = emptyList()
)

@Serializable
data class DailyResponseDto(
    val tehranDate: String,
    val tipOfTheDay: DailyTipDto,
    val dailyChallenge: DailyChallengeDto,
    val instagramHandle: String,
    val challengeCompletedToday: Boolean = false
)

@Serializable
data class CompleteLevelRequestDto(
    val userId: String,
    val levelId: String,
    val answers: List<Int>,
    val usedHint: Boolean = false
)

@Serializable
data class QuestionResultDto(
    val questionId: String,
    val selectedIndex: Int,
    val correctIndex: Int,
    val isCorrect: Boolean,
    val explanationFa: String
)

@Serializable
data class CompleteLevelResponseDto(
    val passed: Boolean,
    val perfectQuiz: Boolean,
    val alreadyCompleted: Boolean,
    val correctCount: Int,
    val totalQuestions: Int,
    val xpEarned: Int,
    val totalXp: Int,
    val streakDays: Int,
    val levelTitle: LevelTitleDto,
    val showInterstitialAd: Boolean,
    val newlyUnlockedBadges: List<String>,
    val newlyUnlockedRegionId: String? = null,
    val questionResults: List<QuestionResultDto> = emptyList(),
    val user: UserProfileDto
)

@Serializable
data class DailyChallengeSubmitRequestDto(
    val userId: String,
    val selectedIndex: Int
)

@Serializable
data class DailyChallengeSubmitResponseDto(
    val isCorrect: Boolean,
    val correctIndex: Int,
    val explanationFa: String,
    val alreadyCompletedToday: Boolean,
    val xpEarned: Int,
    val newlyUnlockedBadges: List<String>,
    val user: UserProfileDto
)

@Serializable
data class ShareTrackRequestDto(
    val cardType: String, // "tip" | "quiz_result"
    val referenceId: String
)

@Serializable
data class ShareTrackResponseDto(
    val ok: Boolean,
    val watermarkHandle: String,
    val instagramUrl: String
)

@Serializable
data class VerifyIapRequestDto(
    val userId: String,
    val store: String, // "cafebazaar" or "myket"
    val sku: String,   // "remove_ads" | "premium_regions_pack" | "pro_monthly" | "pro_quarterly" | "pro_annual" | "heart_refill" | "streak_shield"
    val purchaseToken: String
)

@Serializable
data class VerifyIapResponseDto(
    val verified: Boolean,
    val idempotentReplay: Boolean = false,
    val sandbox: Boolean = true,
    val detail: String = "",
    val adFree: Boolean,
    val premiumRegionsUnlocked: Boolean,
    val isPro: Boolean = false,
    val proExpiresAt: String? = null,
    val unlimitedHearts: Boolean = false,
    val hearts: Int = 5,
    val streakFreezes: Int = 1,
    val newlyUnlockedBadges: List<String> = emptyList(),
    val user: UserProfileDto
)

@Serializable
data class CreatePaymentRequestDto(
    val userId: String,
    val skuId: String,
    val gateway: String = "zarinpal",
    val callbackUrl: String? = null
)

@Serializable
data class CreatePaymentResponseDto(
    val ok: Boolean,
    val orderId: String,
    val skuId: String,
    val amountToman: Int,
    val currency: String = "IRT",
    val gateway: String,
    val authority: String,
    val checkoutUrl: String,
    val sandbox: Boolean = true,
    val status: String,
    val expiresAt: String? = null
)

@Serializable
data class VerifyPaymentRequestDto(
    val userId: String,
    val orderId: String? = null,
    val authority: String? = null,
    val status: String? = "OK"
)

@Serializable
data class PaymentOrderDto(
    val orderId: String,
    val userId: String,
    val skuId: String,
    val amountToman: Int,
    val currency: String = "IRT",
    val gateway: String,
    val authority: String,
    val checkoutUrl: String,
    val status: String,
    val sandbox: Boolean = true,
    val refId: String? = null,
    val createdAt: String = "",
    val verifiedAt: String? = null
)

@Serializable
data class PaymentOrderStatusResponseDto(
    val ok: Boolean,
    val order: PaymentOrderDto,
    val expired: Boolean = false,
    val ttlMinutes: Int = 15,
    val sandbox: Boolean = true
)

@Serializable
data class VerifyPaymentResponseDto(
    val verified: Boolean,
    val idempotentReplay: Boolean = false,
    val sandbox: Boolean = true,
    val entitlementsGranted: Boolean = false,
    val detail: String? = null,
    val order: PaymentOrderDto,
    val entitlements: UserEntitlementsDto? = null,
    val newlyUnlockedBadges: List<String> = emptyList(),
    val user: UserProfileDto? = null
)

@Serializable
data class LeaderboardEntryDto(
    val rank: Int,
    val displayName: String,
    val xp: Int,
    val streakDays: Int,
    val levelTitle: LevelTitleDto
)

@Serializable
data class LeaderboardResponseDto(
    val leaderboard: List<LeaderboardEntryDto>
)

@Serializable
data class MatomoTrackRequestDto(
    val category: String,
    val action: String,
    val name: String? = null,
    val value: Double? = null,
    val userId: String? = null,
    val screenPath: String? = null
)

@Serializable
data class MatomoTrackStatusDto(
    val sent: Boolean,
    val statusCode: Int? = null,
    val reason: String? = null
)

@Serializable
data class MatomoTrackResponseDto(
    val ok: Boolean,
    val matomo: MatomoTrackStatusDto
)

@Serializable
data class LearningPathResponseDto(
    val tehranDate: String,
    val units: List<UnitGuidebookDto> = emptyList(),
    val regions: List<RegionWithLevelsDto> = emptyList(),
    val levels: List<LevelDto> = emptyList(),
    val concepts: List<ConceptCatalogItemDto> = emptyList(),
    val user: UserProfileDto? = null
)

@Serializable
data class ExerciseAttemptRequestDto(
    val userId: String? = null,
    val levelId: String,
    val exerciseId: String,
    val selectedIndex: Int? = null,
    val lineIndex: Int? = null,
    val token: String? = null,
    val orderedLines: List<String>? = null,
    val submittedCode: String? = null,
    val sandboxOutput: String? = null,
    val hintLevelUsed: Int = 0,
    val clientEventId: String? = null
)

@Serializable
data class ExerciseAttemptResponseDto(
    val isCorrect: Boolean,
    val idempotentReplay: Boolean = false,
    val exerciseType: String? = null,
    val difficulty: String,
    val hintLevelUsed: Int = 0,
    val xpEarned: Int,
    val questBonusXp: Int = 0,
    val explanationFa: String,
    val misconceptionFa: String,
    val yourAnswerLabel: String,
    val correctAnswerLabel: String,
    val simplerExampleCode: String,
    val hearts: Int,
    val maxHearts: Int,
    val unlimitedHearts: Boolean = false,
    val mistakeId: String? = null,
    val mistakeRecorded: StoredMistakeDto? = null,
    val srsConcept: StoredSrsConceptDto,
    val user: UserProfileDto
)

@Serializable
data class CompleteInteractiveLessonRequestDto(
    val userId: String? = null,
    val levelId: String,
    val clientEventId: String? = null
)

@Serializable
data class CompleteInteractiveLessonResponseDto(
    val ok: Boolean,
    val idempotentReplay: Boolean = false,
    val levelId: String,
    val isCapstone: Boolean = false,
    val alreadyCompleted: Boolean,
    val perfectQuiz: Boolean,
    val verifiedCorrectCount: Int,
    val totalExercises: Int,
    val xpEarned: Int,
    val questBonus: Int = 0,
    val newlyUnlockedBadges: List<String> = emptyList(),
    val newlyUnlockedRegionId: String? = null,
    val user: UserProfileDto
)

@Serializable
data class LearningReviewSrsItemDto(
    val id: String,
    val titleFa: String,
    val regionId: String,
    val regionTitleFa: String,
    val quickCheckPromptFa: String,
    val quickCheckCode: String,
    val quickCheckLanguage: String,
    val quickCheckOptionsFa: List<String>,
    val quickCheckCorrectIndex: Int,
    val quickCheckExplanationFa: String,
    val masteryPercent: Int,
    val intervalDays: Int,
    val stageIndex: Int,
    val dueDateTehran: String,
    val isDue: Boolean,
    val mistakesCount: Int
)

@Serializable
data class LearningReviewCenterResponseDto(
    val tehranDate: String,
    val hearts: Int,
    val maxHearts: Int,
    val dailyCap: Int = 10,
    val totalDueCount: Int = 0,
    val mistakes: List<StoredMistakeDto> = emptyList(),
    val srsConcepts: List<LearningReviewSrsItemDto> = emptyList(),
    val conceptMastery: List<ConceptMasterySummaryDto> = emptyList(),
    val recommendedDrill: RecommendedDrillDto? = null,
    val user: UserProfileDto? = null
)

@Serializable
data class RepairMistakeRequestDto(
    val userId: String? = null,
    val selectedIndex: Int
)

@Serializable
data class RepairMistakeResponseDto(
    val isCorrect: Boolean,
    val heartRestored: Boolean,
    val hearts: Int,
    val maxHearts: Int,
    val xpEarned: Int,
    val mistake: StoredMistakeDto,
    val user: UserProfileDto
)

@Serializable
data class SrsReviewRequestDto(
    val userId: String? = null,
    val selectedIndex: Int
)

@Serializable
data class SrsReviewResponseDto(
    val isCorrect: Boolean,
    val explanationFa: String,
    val xpEarned: Int,
    val heartRestored: Boolean = false,
    val hearts: Int = 5,
    val maxHearts: Int = 5,
    val srsConcept: StoredSrsConceptDto,
    val user: UserProfileDto
)

@Serializable
data class UpdateGoalsRequestDto(
    val userId: String? = null,
    val dailyXpGoal: Int? = null,
    val useStreakFreeze: Boolean? = null,
    val practiceRefillHeart: Boolean? = null
)

@Serializable
data class UpdateGoalsResponseDto(
    val ok: Boolean,
    val learningState: UserLearningStateDto,
    val user: UserProfileDto
)`,
    },
    {
      id: 'repository',
      fileName: 'HybridCurriculumRepository.kt',
      targetPath: 'app/src/main/java/ir/codeland/app/data/repository/HybridCurriculumRepository.kt',
      language: 'kotlin',
      descriptionFa: 'الگوی Offline-First: ابتدا از JSON محلی داخل assets می‌خواند و در صورت آنلاین بودن از API آپدیت می‌گیرد',
      descriptionEn: 'Offline-first repository reading local assets/curriculum.json with seamless remote API sync',
      code: `package ir.codeland.app.data.repository

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import ir.codeland.app.data.remote.CodeLandApiService
import ir.codeland.app.data.remote.model.CodeLandJson
import ir.codeland.app.data.remote.model.CurriculumBundleDto
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class HybridCurriculumRepository @Inject constructor(
    @ApplicationContext private val context: Context,
    private val api: CodeLandApiService
) {
    /**
     * Loads curriculum from remote API when available, gracefully falling back
     * to the bundled assets/curriculum.json for full offline support.
     */
    suspend fun loadCurriculum(preferRemote: Boolean = true): CurriculumBundleDto =
        withContext(Dispatchers.IO) {
            if (preferRemote) {
                runCatching { api.fetchCurriculum() }
                    .getOrElse { loadBundledAssetsCurriculum() }
            } else {
                loadBundledAssetsCurriculum()
            }
        }

    private fun loadBundledAssetsCurriculum(): CurriculumBundleDto {
        val raw = context.assets.open("curriculum.json")
            .bufferedReader()
            .use { it.readText() }
        return CodeLandJson.decodeFromString(CurriculumBundleDto.serializer(), raw)
    }
}`,
    },
    {
      id: 'keystore_token_store',
      fileName: 'CodeLandKeystoreTokenStore.kt',
      targetPath: 'app/src/main/java/ir/codeland/app/data/local/CodeLandKeystoreTokenStore.kt',
      language: 'kotlin',
      descriptionFa: 'ذخیره‌سازی امن Bearer token و guest recoveryToken با رمزنگاری سخت‌افزاری Android Keystore',
      descriptionEn: 'Hardware-backed Android Keystore store (EncryptedSharedPreferences + MasterKey AES256-GCM) for Bearer and guest recoveryToken persistence',
      code: `package ir.codeland.app.data.local

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import dagger.hilt.android.qualifiers.ApplicationContext
import java.security.MessageDigest
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Hardware-backed Android Keystore storage for session Bearer tokens and
 * per-device guest recovery secrets. Never logs or leaks tokens to regular
 * SharedPreferences.
 */
@Singleton
class CodeLandKeystoreTokenStore @Inject constructor(
    @ApplicationContext private val context: Context
) {
    private val encryptedPrefs: SharedPreferences by lazy {
        val masterKey = MasterKey.Builder(context)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()

        EncryptedSharedPreferences.create(
            context,
            FILE_NAME,
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    fun getBearerToken(): String? =
        encryptedPrefs.getString(KEY_BEARER_TOKEN, null)?.trim()?.takeIf { it.isNotEmpty() }

    fun saveBearerToken(token: String?) {
        val cleaned = token?.trim().orEmpty()
        encryptedPrefs.edit().apply {
            if (cleaned.isEmpty()) remove(KEY_BEARER_TOKEN) else putString(KEY_BEARER_TOKEN, cleaned)
        }.apply()
    }

    fun getRecoveryToken(deviceId: String): String? {
        if (deviceId.isBlank()) return null
        return encryptedPrefs.getString(recoveryKeyFor(deviceId), null)
            ?.trim()
            ?.takeIf { it.isNotEmpty() }
    }

    fun saveRecoveryToken(deviceId: String, recoveryToken: String) {
        val cleaned = recoveryToken.trim()
        if (deviceId.isBlank() || cleaned.isEmpty()) return
        encryptedPrefs.edit()
            .putString(recoveryKeyFor(deviceId), cleaned)
            .apply()
    }

    fun isRecoveryBound(deviceId: String): Boolean {
        if (deviceId.isBlank()) return false
        return encryptedPrefs.getBoolean(boundKeyFor(deviceId), false)
    }

    fun markRecoveryBound(deviceId: String, bound: Boolean) {
        if (deviceId.isBlank()) return
        encryptedPrefs.edit()
            .putBoolean(boundKeyFor(deviceId), bound)
            .apply()
    }

    /**
     * Clears active session Bearer token on explicit sign-out while preserving
     * Keystore-backed guest recovery secrets unless purgeRecovery is true.
     */
    fun clearAuthSession(deviceId: String? = null, purgeRecovery: Boolean = false) {
        encryptedPrefs.edit().apply {
            remove(KEY_BEARER_TOKEN)
            if (purgeRecovery && !deviceId.isNullOrBlank()) {
                remove(recoveryKeyFor(deviceId))
                remove(boundKeyFor(deviceId))
            }
        }.apply()
    }

    private fun deviceHash(deviceId: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(deviceId.trim().toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }.take(24)
    }

    private fun recoveryKeyFor(deviceId: String): String =
        "guest_recovery_token_\${deviceHash(deviceId)}"

    private fun boundKeyFor(deviceId: String): String =
        "guest_recovery_bound_\${deviceHash(deviceId)}"

    private companion object {
        const val FILE_NAME = "codeland_keystore_auth_prefs"
        const val KEY_BEARER_TOKEN = "bearer_access_token"
    }
}`,
    },
  ];
}
