import mongoose from "mongoose";
import dns from "node:dns";

// connect our db
export const connectDB = async () => {
  try {
    // Some local DNS resolvers refuse SRV lookups used by Atlas (mongodb+srv).
    dns.setServers(["8.8.8.8", "1.1.1.1"]);

    const conn = await mongoose.connect(process.env.MONGO_URL as string);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Error: ${(error as Error).message}`);
    process.exit(1); // Exit process with failure
  }
};
