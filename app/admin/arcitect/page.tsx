
import PlaceCollectionManager from "../components/PlaceCollectionManager";

export default function ArcitectAdminPage() {
  return (
    <PlaceCollectionManager
      endpoint="/api/arcitect"
      sectionNumber="03"
      title="Архітектура"
      description="Керування архітектурними пам'ятками Черкас."
    />
  );
}
