#!/usr/bin/env node
/**
 * Batch Channel Import — feeds channels to /api/channels/import one at a time
 * with a delay between each to avoid hammering the API.
 * 
 * Usage: node scripts/batch-import.js
 */

const CHANNELS = [
  // ── Cars & Automotive (50) ──
  '@SavageGeese', '@ThrottleHouse', '@straightpipes', '@Donut',
  '@DougDeMuro', '@carwow', '@RealEngineering', '@JayLeno',
  '@TheSmokingTire', '@SaabKyle04', '@ChrisFix', '@ScottyKilmer',
  '@HooviesGarage', '@VINwiki', '@EdBolian', '@Thatdudeinblue',
  '@RCR', '@EngineeringExplained', '@TFLcar', '@RobDahm',
  '@AdamLZ', '@TaylorRay', '@GommeBT', '@LegitStreetCars',
  '@cleetusmcfarland', '@Shmee150', '@TheStradman', '@samcrac',
  '@WatchJRGo', '@RainPrisk', '@AutoTraderTV', '@MotorTrend',
  '@Supercar_Blondie', '@MatWatson', '@JackUltraMotive',
  '@LexusTech', '@OutOfSpec', '@BjornNyland', '@RSymons',
  '@ParkerNijssen', '@TyrrelsDailyDrive', '@EdmundsVideo',
  '@AlexOnAutos', '@savagegeese', '@RocketScience',
  '@DrivenMediaTV', '@Hoonigan', '@KenBlock', '@MCMtv2',
  '@MightyCarMods', '@PetrolPia',

  // ── Entertainment (50) ──
  '@ChrisStokel', '@Karsten_Runquist', '@Filmento',
  '@ThomasFlight', '@NerdWriter1', '@CinemaTherapy',
  '@EveryFrameAPainting', '@Wisecrack', '@ScreenJunkies',
  '@JeremyJahns', '@ChrisStuckmann', '@Acolytes',
  '@ElvisTheAlien', '@DAngelo', '@PhillyD', '@Blameitonjorge',
  '@SunnyV2', '@MagnatesMedia', '@ColdFusion', '@Aperture',
  '@JCSCriminalPsychology', '@ThatChapter', '@MrBallen',
  '@NileRed', '@BobbyFingers', '@internethistorian',
  '@penguinz0', '@DanMurrell', '@MandaloreGaming',
  '@Emplemon', '@SaberSpark', '@IHateEverything',
  '@RalphTheMovieMaker', '@YMS', '@CaptainMidnight',
  '@PatrickHWillems', '@BrowseyBrowsney', '@TiffanyFerg',
  '@JennyNicholson', '@haboryme', '@TankerBell',
  '@AustinMcConnell', '@TomScott', '@Polymatter',
  '@HalfAsInteresting', '@Wendover', '@RealLifeLore',
  '@JohnnyHarris', '@Vox', '@Kurzgesagt',

  // ── Science (50) ──
  '@smartereveryday', '@Vsauce', '@veritasium', '@MinutePhysics',
  '@numberphile', '@3blue1brown', '@SteveMould', '@BranchEducation',
  '@AlphaPhoenix', '@ActionLab', '@NileRed', '@NileBlue',
  '@Cheddar', '@TierZoo', '@SciShow', '@SabineHossenfelder',
  '@DrBecky', '@AstroKobi', '@SEA', '@SpaceRip',
  '@Astrum', '@ScottManley', '@CoolWorlds', '@AstronomyPictures',
  '@ArvinAsh', '@AntsCanada', '@BenGThomas', '@ScienceClic',
  '@PhysicsGirl', '@UpAndAtom', '@LookingGlassUniverse',
  '@SixtySymbols', '@PeriodicVideos', '@Computerphile',
  '@StandUpMaths', '@ZachStar', '@TibeesTibs',
  '@PBSSpaceTime', '@PBSEons', '@Kurzgesagt',
  '@QuantaScienceChannel', '@FloatingUniversity',
  '@FermiLab', '@MinuteEarth', '@AsapSCIENCE',
  '@PracticalEngineering', '@MarkRober', '@ElectroBOOM',
  '@TechnologyConnections', '@BigThink',

  // ── Travel (50) ──
  '@drewbinsky', '@KaraAndNate', '@LostLeBlanc', '@YesFam',
  '@GabrielTraveler', '@SamChui', '@BaldAndBankrupt',
  '@HaraldBaldr', '@KurtCaz', '@IndiegoTravel',
  '@MarkWiens', '@TheFoodRanger', '@BestEverFoodReviewShow',
  '@DamonAndJo', '@VisualPolitik', '@GoNomad',
  '@TravelBeans', '@BenMorris', '@BackpackerBen',
  '@JetLag', '@WendoverProductions', '@HalfAsInteresting',
  '@NomadCapitalist', '@ProjectNightfall', '@NasDaily',
  '@MrBen', '@PeterSantenello', '@PPPeter',
  '@EvaZuBeck', '@ItchyBoots', '@CyclingTheGlobe',
  '@RickSteves', '@WoltersWorld', '@SamJones',
  '@HopScotchTheGlobe', '@CalMcKinley', '@TravelingRobert',
  '@DavidHoffman', '@SimonWilson', '@MigrationOlogy',
  '@GeoGuessr', '@AtomicMarvel', '@JetSetFly',
  '@WayAway', '@TravelMaxx', '@TheTimTraveller',
  '@AnthonyBourdainParts', '@ExplorersWeb', '@PhilGood',
  '@TravelTomTom', '@BackpackingBananas',

  // ── Cooking (50) ──
  '@JoshuaWeissman', '@AdamRagusea', '@EthanChlebowski',
  '@BrianLagerstrom', '@InternetShaquille', '@SamTheCookingGuy',
  '@ChefJeanPierre', '@RecipeTinEats', '@NotAnotherCookingShow',
  '@MiddleEats', '@ProHomeCooks', '@ChineseCookingDemystified',
  '@PickUpLimes', '@RainbowPlantLife', '@SauceStar',
  '@HelpfulVanCook', '@ItsAliveWithBrad', '@ChefSteps',
  '@BingingWithBabish', '@SortedFood', '@FoodWishes',
  '@AlexFrenchGuyCooking', '@GugaFoods', '@SoupedUpRecipes',
  '@MadeWithLau', '@AaronAndClaire', '@Maangchi',
  '@PailinKitchen', '@MarionKitchen', '@RecipesAreSimple',
  '@FrenchCookingAcademy', '@LauraInTheKitchen',
  '@FoodGeek', '@GlenAndFriends', '@TheBoyWhoBakes',
  '@StanEfFermentables', '@AtLeastItsHealthy',
  '@AmyLearnsToCook', '@CookingTreeYT', '@Preppy',
  '@EmmasCookery', '@TheHappyPear', '@WiltshiresFarm',
  '@FitMenCook', '@MealPrepSunday', '@HealthyJunkFood',
  '@CheapLazyVegan', '@TheKoreanVegan', '@YeungManCooking',
  '@WokOfLife', '@SeonkyoungLongest',

  // ── Technology (30) ──
  '@MrWhoseTheBoss', '@AustinEvans', '@DaveLee',
  '@JerryRigEverything', '@Mrkeybrd', '@ShortCircuit',
  '@TechLinked', '@ReneMRitchie', '@iJustine',
  '@JonathanMorrison', '@UrAvgConsumer', '@UnboxTherapy',
  '@DetroitBORG', '@MaxTech', '@TechAltar',
  '@ColdFusionTV', '@MendTheGap', '@TechOverSimplified',
  '@SnazzyLabs', '@ThioJoe', '@NetworkChuck',
  '@TechWithTim', '@ForrestKnight', '@BenNasty',
  '@ChrisTitusTech', '@LevelOneTechs', '@GamingCareerGuide',
  '@MattWolfe', '@AllAboutAI', '@WorldOfAI',

  // ── AI & Programming (30) ──
  '@Fireship', '@TraversyMedia', '@WebDevSimplified',
  '@ThePrimeTime', '@TheoT', '@BenAwad', '@JackHerrington',
  '@NetNinja', '@KevinPowell', '@JamesQQuick',
  '@CodeWithChris', '@CleverProgrammer', '@ProgrammingWithMosh',
  '@faborez', '@ByteByteGo', '@ArjanCodes',
  '@mclovin', '@TwoMinutePapers', '@YannicKilcher',
  '@SentDex', '@DaveShap', '@MatthewBerman',
  '@AIExplained', '@AssemblyAI', '@HuggingFace',
  '@DeepLearningAI', '@3Blue1Brown', '@LexClips',
  '@CodeBullet', '@SebastianLague',

  // ── Stocks & Investing (30) ──
  '@GrahamStephan', '@MeetKevin', '@AndreiJikh',
  '@MarkTilbury', '@HumphreyYang', '@NateOBrien',
  '@TobyNewbatt', '@SashaYanshin', '@StockMoe',
  '@ClayTrader', '@ZipTrader', '@TickerSymbolYOU',
  '@TomNash', '@EverythingMoney', '@JosephCarlson',
  '@InvestAnswers', '@CoinBureau', '@BenjaminCowen',
  '@DataDash', '@AltcoinDaily', '@CryptoJebb',
  '@BitcoinUniversity', '@RaulPal', '@InvestorsGrowthCast',
  '@TheSwedishInvestor', '@InvestWithSven', '@DividendData',
  '@LetsTalkMoney', '@BeatTheBush', '@MoneyGuyShow',

  // ── Finance & Personal Finance (30) ──
  '@DaveRamsey', '@WhiteBoardFinance', '@MissBeHelpful',
  '@CalebHammer', '@MoneyWithKatie', '@NicolesView',
  '@BrianFeroldi', '@RamitSethi', '@TheFinancialDiet',
  '@OurRichJourney', '@MiniRetireGirl', '@JarradMorrow',
  '@AzulWells', '@TwoSidesOfFI', '@BenFelixCSI',
  '@PatrickBoyleOnFinance', '@PlainBagel', '@NewMoney',
  '@MarkoWhiteBoard', '@RyanScribner', '@CharlieChang',
  '@FinanciallyFluent', '@MoneyForTheRestOfUs',
  '@NextLevelLife', '@PraxisFinance', '@BrokenMoneyGuy',
  '@TheMoneyGPS', '@EconomicsExplained', '@MoneySmart',
  '@ClearValueTax',
]

const SERVER = 'http://localhost:3847'
const DELAY_MS = 1500 // 1.5s between imports to be gentle
const BATCH_SIZE = 10 // log progress every N channels

async function importChannel(handle) {
  try {
    const res = await fetch(`${SERVER}/api/channels/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: handle }),
    })
    const data = await res.json()
    if (data.success) {
      if (data.already_existed) {
        return { handle, status: 'exists', name: data.channel?.name }
      }
      return {
        handle,
        status: 'imported',
        name: data.channel?.name,
        outliers: data.outliers_found,
        subs: data.channel?.subscribers,
      }
    } else {
      return { handle, status: 'failed', error: data.error }
    }
  } catch (err) {
    return { handle, status: 'error', error: err.message }
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function main() {
  console.log(`\n🚀 Batch importing ${CHANNELS.length} channels...\n`)
  
  const results = { imported: 0, exists: 0, failed: 0, errors: [] }
  
  for (let i = 0; i < CHANNELS.length; i++) {
    const handle = CHANNELS[i]
    const result = await importChannel(handle)
    
    if (result.status === 'imported') {
      results.imported++
      console.log(`  ✅ ${handle} → ${result.name} (${result.subs} subs, ${result.outliers} outliers)`)
    } else if (result.status === 'exists') {
      results.exists++
      console.log(`  ⏭️  ${handle} → already exists (${result.name})`)
    } else {
      results.failed++
      results.errors.push({ handle, error: result.error })
      console.log(`  ❌ ${handle} → ${result.error}`)
    }
    
    // Progress report
    if ((i + 1) % BATCH_SIZE === 0) {
      const pct = Math.round(((i + 1) / CHANNELS.length) * 100)
      console.log(`\n  📊 Progress: ${i + 1}/${CHANNELS.length} (${pct}%) — ${results.imported} new, ${results.exists} existing, ${results.failed} failed\n`)
    }
    
    // Delay between requests
    if (i < CHANNELS.length - 1) {
      await sleep(DELAY_MS)
    }
  }
  
  console.log(`\n${'═'.repeat(60)}`)
  console.log(`✅ COMPLETE: ${results.imported} imported, ${results.exists} already existed, ${results.failed} failed`)
  console.log(`${'═'.repeat(60)}\n`)
  
  if (results.errors.length > 0) {
    console.log('Failed channels:')
    results.errors.forEach(e => console.log(`  - ${e.handle}: ${e.error}`))
  }
}

main().catch(console.error)
