
type Vehicle = {
  id?: number;
  registration: string;
  make: string;
  model: string;
  year: number;
  transmission: string;
  fuel: string;
  status?: string;
};

type VehicleTableProps = {
  vehicles: Vehicle[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
};

function VehicleTable({
  vehicles,
  onEdit,
  onDelete,
}: VehicleTableProps) {
  const cellStyle: React.CSSProperties = {
    padding: "10px 5px",
    borderBottom: "1px solid #e5e7eb",
    textAlign: "center",
    fontSize: "12px",
    overflowWrap: "anywhere",
  };

  const headerStyle: React.CSSProperties = {
    padding: "12px 4px",
    background: "#244A9B",
    color: "white",
    fontSize: "12px",
    textAlign: "center",
    fontWeight: 700,
    whiteSpace: "normal",
  };

  return (
    <table
      style={{
        width: "100%",
        tableLayout: "fixed",
        borderCollapse: "collapse",
        background: "white",
        borderRadius: "10px",
      }}
    >
      <colgroup>
        <col style={{ width: "6%" }} />
        <col style={{ width: "15%" }} />
        <col style={{ width: "10%" }} />
        <col style={{ width: "10%" }} />
        <col style={{ width: "7%" }} />
        <col style={{ width: "13%" }} />
        <col style={{ width: "8%" }} />
        <col style={{ width: "12%" }} />
        <col style={{ width: "19%" }} />
      </colgroup>

      <thead>
        <tr>
          <th style={headerStyle}>ID</th>
          <th style={headerStyle}>Registration</th>
          <th style={headerStyle}>Make</th>
          <th style={headerStyle}>Model</th>
          <th style={headerStyle}>Year</th>
          <th style={headerStyle}>Transmission</th>
          <th style={headerStyle}>Fuel</th>
          <th style={headerStyle}>Status</th>
          <th style={headerStyle}>Actions</th>
        </tr>
      </thead>

      <tbody>
        {vehicles.length === 0 ? (
          <tr>
            <td
              colSpan={9}
              style={{
                ...cellStyle,
                padding: "25px",
                fontSize: "14px",
              }}
            >
              No vehicles found.
            </td>
          </tr>
        ) : (
          vehicles.map((vehicle) => (
            <tr key={vehicle.id}>
              <td style={cellStyle}>{vehicle.id ?? "-"}</td>

              <td style={cellStyle}>
                {vehicle.registration}
              </td>

              <td style={cellStyle}>{vehicle.make}</td>

              <td style={cellStyle}>{vehicle.model}</td>

              <td style={cellStyle}>{vehicle.year}</td>

              <td style={cellStyle}>
                {vehicle.transmission}
              </td>

              <td style={cellStyle}>{vehicle.fuel}</td>

              <td style={cellStyle}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "5px 7px",
                    borderRadius: "20px",
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "white",
                    background:
                      vehicle.status === "Available"
                        ? "#2E7D32"
                        : vehicle.status === "Maintenance"
                        ? "#ED9B22"
                        : "#D32F2F",
                  }}
                >
                  {vehicle.status || "Available"}
                </span>
              </td>

              <td style={cellStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "4px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    disabled={vehicle.id === undefined}
                    onClick={() => {
                      if (vehicle.id !== undefined) {
                        onEdit(vehicle.id);
                      }
                    }}
                    style={{
                      background: "#1976D2",
                      color: "white",
                      border: "none",
                      padding: "6px 8px",
                      borderRadius: "5px",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    Edit
                  </button>

                  <button
                    disabled={vehicle.id === undefined}
                    onClick={() => {
                      if (vehicle.id !== undefined) {
                        onDelete(vehicle.id);
                      }
                    }}
                    style={{
                      background: "#D32F2F",
                      color: "white",
                      border: "none",
                      padding: "6px 8px",
                      borderRadius: "5px",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

export default VehicleTable;
