
import PlaceCollectionManager from "../components/PlaceCollectionManager";

export default function WhereToGoAdminPage() {
  return (
    <PlaceCollectionManager
      endpoint="/api/where-to-go"
      sectionNumber="02"
      title="Популярні місця"
      description="Керування місцями для блоку «Куди піти в перший день»."
    />
  );
}
