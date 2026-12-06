import { useLocalSearchParams } from "expo-router";
import ARModelViewer from "../../components/ARModelViewer";

export default function DesignerViewARScreen() {
  const { modelUrl, projectTitle } = useLocalSearchParams();

  return (
    <ARModelViewer
      modelUrl={modelUrl as string}
      projectTitle={projectTitle as string}
    />
  );
}
