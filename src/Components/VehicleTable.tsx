
import type { CSSProperties } from "react";
import useMediaQuery from "@mui/material/useMediaQuery";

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
  const isMobile = useMediaQuery("(max-width:700px)");

  const getStatusColor = (status?: string) => {
    if (status === "Available") return "#2E7D32";
    if (status === "Maintenance") return "#ED9B22";
    return "#D32F2F";
  };

  const buttonStyle = (
    background: string
  ): CSSProperties => ({
    background,
    color: "white",
    border: "none",
    padding: "9px 14px",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
    flex: 1,
  });

  if (vehicles.length === 0) {
    return (
      <div style={{ padding: "25px", textAlign: "center" }}>
        No vehicles found.
      </div>
    );
  }

  // MOBILE VIEW: Vehicle cards
  if (isMobile) {
    return (
      <div style={{ display: "grid", gap: "14px", width: "100%" }}>
        {vehicles.map((vehicle) => (
          <div
            key={vehicle.id ?? vehicle.registration}
            style={{
              background: "white",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "15px",
              boxShadow: "0 2px 7px rgba(0,0,0,0.06)",
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                marginBottom: "13px",
              }}
            >
              <div style={{ fontSize: "17px", fontWeight: 700, color: "#244A9B" }}>
                {vehicle.registration}
              </div>

              <span
                style={{
                  background: getStatusColor(vehicle.status),
                  color: "white",
                  padding: "5px 10px",
                  borderRadius: "20px",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                {vehicle.status || "Available"}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "12px",
                minWidth: 0,
              }}
            >
              {[
                ["ID", vehicle.id ?? "-"],
                ["Make", vehicle.make],
                ["Model", vehicle.model],
                ["Year", vehicle.year],
                ["Transmission", vehicle.transmission],
                ["Fuel", vehicle.fuel],
              ].map(([label, value]) => (
                <div key={label} style={{ minWidth: 0 }}>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: "11px",
                      marginBottom: "3px",
                    }}
                  >
                    {label}
                  </div>
                  <div
                    style={{
                      color: "#1e293b",
                      fontSize: "13px",
                      fontWeight: 600,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {value}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                marginTop: "16px",
                borderTop: "1px solid #e5e7eb",
                paddingTop: "13px",
              }}
            >
              <button
                disabled={vehicle.id === undefined}
                onClick={() => {
                  if (vehicle.id !== undefined) onEdit(vehicle.id);
                }}
                style={{
                  ...buttonStyle("#1976D2"),
                  opacity: vehicle.id === undefined ? 0.5 : 1,
                }}
              >
                Edit
              </button>

              <button
                disabled={vehicle.id === undefined}
                onClick={() => {
                  if (vehicle.id !== undefined) onDelete(vehicle.id);
                }}
                style={{
                  ...buttonStyle("#D32F2F"),
                  opacity: vehicle.id === undefined ? 0.5 : 1,
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // DESKTOP VIEW: Table
  const cellStyle: CSSProperties = {
    padding: "11px 6px",
    borderBottom: "1px solid #e5e7eb",
    textAlign: "center",
    fontSize: "12px",
    overflowWrap: "anywhere",
  };

  const headerStyle: CSSProperties = {
    padding: "12px 5px",
    background: "#244A9B",
    color: "white",
    fontSize: "12px",
    textAlign: "center",
    fontWeight: 700,
    overflowWrap: "anywhere",
  };

  return (
    <div style={{ width: "100%", overflow: "hidden" }}>
      <table
        style={{
          width: "100%",
          tableLayout: "fixed",
          borderCollapse: "collapse",
          background: "white",
        }}
      >
        <colgroup>
          <col style={{ width: "5%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "14%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "19%" }} />
        </colgroup>

        <thead>
          <tr>
            {["ID", "Registration", "Make", "Model", "Year", "Transmission", "Fuel", "Status", "Actions"].map((heading) => (
              <th key={heading} style={headerStyle}>{heading}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {vehicles.map((vehicle) => (
            <tr key={vehicle.id ?? vehicle.registration}>
              <td style={cellStyle}>{vehicle.id ?? "-"}</td>
              <td style={cellStyle}>{vehicle.registration}</td>
              <td style={cellStyle}>{vehicle.make}</td>
              <td style={cellStyle}>{vehicle.model}</td>
              <td style={cellStyle}>{vehicle.year}</td>
              <td style={cellStyle}>{vehicle.transmission}</td>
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
                    background: getStatusColor(vehicle.status),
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
                    gap: "5px",
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    disabled={vehicle.id === undefined}
                    onClick={() => {
                      if (vehicle.id !== undefined) onEdit(vehicle.id);
                    }}
                    style={{
                      ...buttonStyle("#1976D2"),
                      padding: "7px 9px",
                      fontSize: "11px",
                    }}
                  >
                    Edit
                  </button>
                  <button
                    disabled={vehicle.id === undefined}
                    onClick={() => {
                      if (vehicle.id !== undefined) onDelete(vehicle.id);
                    }}
                    style={{
                      ...buttonStyle("#D32F2F"),
                      padding: "7px 9px",
                      fontSize: "11px",
                    }}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default VehicleTable;
