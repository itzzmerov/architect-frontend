import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
    ...config,
    name: "ARchitect",
    slug: "architect",
    version: "1.0.0",
    extra: {
        // 🔧 Change this to your production backend URL
        apiUrl: process.env.API_URL || "https://architect-db.onrender.com/api/",
        eas: {
            projectId: "your-eas-project-id"
        }
    }
});