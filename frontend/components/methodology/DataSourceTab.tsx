import styles from "./DataSourceTab.module.css";

const groups = [
  {
    category: "Census Tract Data",
    sources: [{
      name: "2020 Census Tracts",
      year: "2020",
      href: "https://data.cityofnewyork.us/City-Government/2020-Census-Tracts/63ge-mke6",
      use: "We use census tract midpoints to calculate travel times and show trip origins in the zoomed-in neighborhood view.",
    }],
  },
  {
    category: "Neighborhood Tabulation Area Data",
    sources: [{
      name: "NTA demographics data",
      year: "2020",
      href: "https://www.nyc.gov/content/planning/pages/resources/datasets/neighborhood-tabulation",
      use: "We measure access to sports facilities for each Neighborhood Tabulation Area (NTA).",
    }],
  },
  {
    category: "Athletic Facilities",
    sources: [{
      name: "Athletic Facilities",
      year: "2026",
      href: "https://data.cityofnewyork.us/dataset/Athletic-Facilities/qpgi-ckmp",
      use: "Active facilities serve as destinations for travel time calculations.",
    }],
  },
  {
    category: "Transit and Streets",
    sources: [
      {
        name: "LION street network",
        year: "—",
        href: "https://data.cityofnewyork.us/City-Government/LION/2v4z-66xt/about_data",
        use: "Streets and paths define walking routes.",
      },
      {
        name: "MTA static GTFS",
        year: "2026",
        href: "https://www.mta.info/developers",
        use: "Transit schedules help estimate waiting and riding times.",
      },
    ],
  },
  {
    category: "ACS Population Data",
    sources: [{
      name: "American Community Survey",
      year: "2020–2024",
      href: "https://www.nyc.gov/content/planning/pages/resources/datasets/american-community-survey",
      use: "Users can select demographic indicators from the ACS to compare with access to sports facilities across neighborhoods.",
    }],
  },
  {
    category: "Map Data",
    sources: [{
      name: "Mapbox basemap credits",
      year: "—",
      href: "https://www.mapbox.com/about/maps/",
      use: "Mapbox provides the background maps for the opening story and the interactive map.",
    }],
  },
];

export default function DataSourceTab() {
  return (
    <section>
      <h1 id="sources-title" style={{ fontSize: 48, fontWeight: 700, margin: 0 }}>Data Source</h1>
      <div style={{ overflowX: "auto", marginTop: 36 }}>
        <table className={styles.table} aria-labelledby="sources-title">
          <colgroup>
            <col style={{ width: "24%" }} />
            <col style={{ width: "1%" }} />
            <col style={{ width: "1%" }} />
            <col />
          </colgroup>
          {groups.map(({ category, sources }) => (
            <tbody key={category}>
              {sources.map(({ name, href, year, use }, index) => (
                <tr key={href}>
                  {index === 0 && <th scope="rowgroup" rowSpan={sources.length}>{category}</th>}
                  <td>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`View ${name}`}>
                      View
                    </a>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }} aria-label={year === "—" ? "Year unknown" : `Year ${year}`}>{year}</td>
                  <td>{use}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}
