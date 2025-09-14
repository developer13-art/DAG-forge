import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { sql } from "drizzle-orm";
import { 
  users,
  predictionMarkets,
  tasks,
  achievements,
  userTasks,
  userAchievements,
  predictions,
  rewards
} from "../shared/schema";

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

async function clearDatabase() {
  console.log("🧹 Clearing database to start with clean state...");

  try {
    // Clear all data from tables (order matters due to foreign key constraints)
    console.log("Clearing user-related data...");
    await db.delete(rewards);
    await db.delete(userAchievements);
    await db.delete(userTasks);
    await db.delete(predictions);
    
    console.log("Clearing platform content...");
    await db.delete(achievements);
    await db.delete(tasks);
    await db.delete(predictionMarkets);
    
    console.log("Clearing users...");
    await db.delete(users);

    console.log("✅ Database cleared successfully!");
    console.log("");
    console.log("🎯 Platform is now ready for dynamic content creation!");
    console.log("");
    console.log("👑 ADMIN ACCESS:");
    console.log("Connect wallet: 0x82e160da7180AF3e2BB89D7095296d61e139a5a4");
    console.log("This wallet will automatically receive admin privileges.");
    console.log("");
    console.log("🔧 ADMIN CAPABILITIES:");
    console.log("• Create and manage prediction markets");
    console.log("• Create and manage user tasks");
    console.log("• Create and manage achievements");
    console.log("• Manage user accounts and permissions");
    console.log("• Real-time updates broadcast to all users");
    console.log("");
    console.log("📱 USERS can now:");
    console.log("• Register new accounts (1000 BDAG signup bonus)");
    console.log("• Connect wallets to participate");
    console.log("• Engage with admin-created content");
    console.log("• Earn rewards through dynamic interactions");

  } catch (error) {
    console.error("❌ Error clearing database:", error);
    throw error;
  }
}

// Run the clearing
clearDatabase().then(() => {
  console.log("🎉 Database ready for dynamic content creation!");
  process.exit(0);
}).catch((error) => {
  console.error("💥 Database clear failed:", error);
  process.exit(1);
});