
import PlaceCollectionManager from "../components/PlaceCollectionManager";

export default function ArcitectAdminPage() {
  return (
    <PlaceCollectionManager
      endpoint="/api/architect"
      sectionNumber="03"
      title="Архітектура"
      description="Керування архітектурними пам'ятками Черкас."
    />
  );
}
