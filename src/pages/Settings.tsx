
import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";

import SaveIcon from "@mui/icons-material/Save";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import api from "../services/api";

interface SettingsData {
  id?: number | null;
  school_id?: number;
  schoolName: string;
  phone: string;
  email: string;
  address: string;
  registrationNumber: string;
  defaultLessonDuration: number;
  defaultLessonPrice: number;
}

interface LessonPackagePrice {
  code: string;
  name: string;
  price: number;
  duration: number;
}

interface FixedLessonPackage {
  id?: number;
  service_code: string;
  package_name: string;
  lesson_count: number;
  total_price: number;
  vehicle_code: string;
  included_services: string[];
}

interface SchoolLogoRequest {
  id: number;
  logo_path: string;
  status: string;
  submitted_at: string;
  reviewed_at?: string;
  rejection_reason?: string;
}

const vehicleOptions = [
  { value: "code8", label: "Code 8" },
  { value: "code10", label: "Code 10" },
  { value: "code14", label: "Code 14" },
];

const serviceOptions = [
  { value: "car_hire", label: "Car hire" },
  { value: "booking", label: "Booking" },
  { value: "issuing", label: "Issuing" },
  { value: "transport", label: "Transport" },
];

const defaultSettings: SettingsData = {
  schoolName: "DrivePro-SA",
  phone: "",
  email: "",
  address: "",
  registrationNumber: "",
  defaultLessonDuration: 60,
  defaultLessonPrice: 0,
};

const defaultLessonPackages: LessonPackagePrice[] = [
  {
    code: "manual_k53_test",
    name: "Manual K53 Code Preparation",
    price: 0,
    duration: 60,
  },
  {
    code: "manual_code8_k53",
    name: "Code 8 K53 Preparation",
    price: 0,
    duration: 60,
  },
  {
    code: "manual_code10_k53",
    name: "Code 10 K53 Preparation",
    price: 0,
    duration: 60,
  },
  {
    code: "refresher_own_car",
    name: "Driving Refresher - Own Vehicle",
    price: 0,
    duration: 60,
  },
  {
    code: "learners_test",
    name: "Learner's Licence Test Preparation",
    price: 0,
    duration: 60,
  },
  {
    code: "automatic_code8_refresher",
    name: "Automatic Code 8 K53 Preparation",
    price: 0,
    duration: 60,
  },
];

const legacyServiceNames: Record<string, string> = {
  manual_k53_test: "Manual refresher - K53 test",
  manual_code8_k53: "Manual refresher - Code 8 K53",
  manual_code10_k53: "Manual refresher - Code 10 K53",
  refresher_own_car: "Refresher using own car",
  learners_test: "Learner's test",
  automatic_code8_refresher: "Automatic - Code 8 refresher",
};

const updateLegacyPackageName = (
  packageName: string,
  serviceCode: string
) => {
  const oldName = legacyServiceNames[serviceCode];

  const newName = defaultLessonPackages.find(
    (item) => item.code === serviceCode
  )?.name;

  if (!oldName || !newName) return packageName;
  if (packageName === oldName) return newName;

  if (packageName.startsWith(`${oldName} - `)) {
    return `${newName}${packageName.substring(oldName.length)}`;
  }

  return packageName;
};

const getLogoUrl = (logoPath: string) => {
  if (!logoPath) return "";

  if (/^https?:\/\//i.test(logoPath)) {
    return logoPath;
  }

  const baseURL = (api.defaults.baseURL || "http://localhost:5000")
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");

  return `${baseURL}${logoPath.startsWith("/") ? "" : "/"}${logoPath}`;
};

export default function Settings() {
  const isSystemAdministrator = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");

      return (
        String(user.role || "").trim().toLowerCase() ===
        "system administrator"
      );
    } catch {
      return false;
    }
  })();

  const [settings, setSettings] =
    useState<SettingsData>(defaultSettings);

  const [lessonPackages, setLessonPackages] =
    useState<LessonPackagePrice[]>(defaultLessonPackages);

  const [fixedPackages, setFixedPackages] =
    useState<FixedLessonPackage[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [schoolLogoUploading, setSchoolLogoUploading] = useState(false);

  const [appLogo, setAppLogo] = useState("");
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [schoolLogo, setSchoolLogo] = useState("");
  const [selectedSchoolLogo, setSelectedSchoolLogo] =
    useState<File | null>(null);
  const [schoolLogoPreview, setSchoolLogoPreview] = useState("");

  const [logoRequest, setLogoRequest] =
    useState<SchoolLogoRequest | null>(null);

  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // =====================================================
  // LOAD SETTINGS AND LOGO INFORMATION
  // =====================================================

  const loadSettings = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const requests: Promise<any>[] = [
        api.get("/settings"),
        api.get("/settings/lesson-package-prices"),
        api.get("/settings/fixed-lesson-packages"),
      ];

      if (isSystemAdministrator) {
        requests.push(api.get("/app-logo"));
      } else {
        requests.push(api.get("/my-school-logo"));
        requests.push(api.get("/my-school-logo-request"));
      }

      const responses = await Promise.all(requests);

      const settingsResponse = responses[0];
      const pricesResponse = responses[1];
      const fixedPackagesResponse = responses[2];

      if (settingsResponse.data) {
        setSettings({
          ...defaultSettings,
          ...settingsResponse.data,
        });
      }

      if (isSystemAdministrator) {
        setAppLogo(responses[3]?.data?.appLogo || "");
      } else {
        setSchoolLogo(responses[3]?.data?.logo || "");
        setLogoRequest(responses[4]?.data?.request || null);
      }

      const savedPrices = Array.isArray(pricesResponse.data)
        ? pricesResponse.data
        : [];

      setLessonPackages(
        defaultLessonPackages.map((item) => {
          const saved = savedPrices.find(
            (price: any) => price.code === item.code
          );

          return {
            ...item,
            price: saved ? Number(saved.price) : 0,
            duration: saved
              ? Number(saved.duration ?? saved.lesson_duration ?? 60)
              : 60,
          };
        })
      );

      const saved = fixedPackagesResponse.data?.packages;

      setFixedPackages(
        Array.isArray(saved)
          ? saved.map((item: any) => {
              let services: string[] = [];

              if (Array.isArray(item.included_services)) {
                services = item.included_services;
              } else if (
                typeof item.included_services === "string"
              ) {
                try {
                  const parsed = JSON.parse(item.included_services);

                  if (Array.isArray(parsed)) {
                    services = parsed;
                  }
                } catch {
                  services = [];
                }
              }

              const serviceCode = String(item.service_code || "");
              const originalName = String(item.package_name || "");

              return {
                id: item.id,
                service_code: serviceCode,
                package_name: updateLegacyPackageName(
                  originalName,
                  serviceCode
                ),
                lesson_count: Number(item.lesson_count) || 5,
                total_price: Number(item.total_price) || 0,
                vehicle_code: String(item.vehicle_code || ""),
                included_services: services,
              };
            })
          : []
      );
    } catch (error: any) {
      console.error("Error loading settings:", error);

      setErrorMessage(
        error?.response?.data?.message ||
          "Failed to load settings. Check your connection and permissions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // =====================================================
  // LOGO PREVIEWS
  // =====================================================

  useEffect(() => {
    if (!selectedLogo) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(selectedLogo);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedLogo]);

  useEffect(() => {
    if (!selectedSchoolLogo) {
      setSchoolLogoPreview("");
      return;
    }

    const url = URL.createObjectURL(selectedSchoolLogo);
    setSchoolLogoPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedSchoolLogo]);

  // =====================================================
  // GENERAL SETTINGS
  // =====================================================

  const handleChange = (
    field: keyof SettingsData,
    value: string | number
  ) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =====================================================
  // INDIVIDUAL SERVICE PRICES
  // =====================================================

  const handleServiceChange = (
    code: string,
    field: "price" | "duration",
    value: string
  ) => {
    const numberValue = value === "" ? 0 : Number(value);

    setLessonPackages((previous) =>
      previous.map((item) =>
        item.code === code
          ? {
              ...item,
              [field]: Number.isFinite(numberValue)
                ? numberValue
                : 0,
            }
          : item
      )
    );
  };

  // =====================================================
  // PACKAGE DETAILS
  // =====================================================

  const handleFixedPackageChange = (
    index: number,
    field:
      | "package_name"
      | "lesson_count"
      | "total_price"
      | "vehicle_code",
    value: string | number
  ) => {
    setFixedPackages((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // =====================================================
  // OPTIONAL PACKAGE SERVICES
  // =====================================================

  const toggleIncludedService = (
    index: number,
    service: string,
    checked: boolean
  ) => {
    setFixedPackages((previous) =>
      previous.map((item, itemIndex) => {
        if (itemIndex !== index) return item;

        const current = item.included_services || [];

        return {
          ...item,
          included_services: checked
            ? [...new Set([...current, service])]
            : current.filter((value) => value !== service),
        };
      })
    );
  };

  // =====================================================
  // ADD PACKAGE
  // =====================================================

  const addFixedPackage = (
    serviceCode: string,
    vehicleCode: string
  ) => {
    const service = lessonPackages.find(
      (item) => item.code === serviceCode
    );

    const vehicle = vehicleOptions.find(
      (item) => item.value === vehicleCode
    );

    const nextCount =
      fixedPackages.filter(
        (item) =>
          item.service_code === serviceCode &&
          item.vehicle_code === vehicleCode
      ).length + 1;

    setFixedPackages((previous) => [
      ...previous,
      {
        service_code: serviceCode,
        package_name:
          `${service?.name || "Lesson"} - ${vehicle?.label || "Vehicle"} - 5 lessons (${nextCount})`,
        lesson_count: 5,
        total_price: 0,
        vehicle_code: vehicleCode,
        included_services: [],
      },
    ]);
  };

  const removeFixedPackage = (index: number) => {
    setFixedPackages((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  // =====================================================
  // SAVE ALL SETTINGS
  // =====================================================

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      setErrorMessage("");

      if (!settings.schoolName.trim()) {
        setErrorMessage("Please enter the driving school name.");
        return;
      }

      const names = new Set<string>();

      for (const item of fixedPackages) {
        const validVehicle = vehicleOptions.some(
          (vehicle) => vehicle.value === item.vehicle_code
        );

        const validServices =
          Array.isArray(item.included_services) &&
          item.included_services.every((service) =>
            serviceOptions.some(
              (option) => option.value === service
            )
          );

        if (
          !item.package_name.trim() ||
          item.package_name.trim().length > 100 ||
          !lessonPackages.some(
            (service) => service.code === item.service_code
          ) ||
          !Number.isInteger(item.lesson_count) ||
          item.lesson_count < 2 ||
          item.lesson_count > 100 ||
          !Number.isFinite(item.total_price) ||
          item.total_price < 0 ||
          item.total_price > 1000000 ||
          !validVehicle ||
          !validServices
        ) {
          setErrorMessage(
            "Please check the details of the package you created. Every package must have a name, valid vehicle code, lesson count and price."
          );
          return;
        }

        const key =
          `${item.service_code}:${item.package_name.trim().toLowerCase()}`;

        if (names.has(key)) {
          setErrorMessage(
            "Package names must be unique within each service. Please use different names."
          );
          return;
        }

        names.add(key);
      }

      await api.put("/settings", settings);

      await api.put("/settings/lesson-package-prices", {
        prices: lessonPackages.map((item) => ({
          code: item.code,
          price: item.price || 0,
          duration: item.duration || 60,
        })),
      });

      await api.put("/settings/fixed-lesson-packages", {
        packages: fixedPackages.map((item) => ({
          service_code: item.service_code,
          package_name: item.package_name.trim(),
          lesson_count: item.lesson_count,
          total_price: item.total_price || 0,
          vehicle_code: item.vehicle_code,
          included_services: item.included_services || [],
        })),
      });

      setMessage("Settings saved successfully!");
      await loadSettings();
    } catch (error: any) {
      console.error("Error saving settings:", error);

      setErrorMessage(
        error?.response?.data?.message ||
          "Failed to save settings. Check the backend and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // VALIDATE LOGO FILE
  // =====================================================

  const validateLogo = (file: File): string | null => {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      return "Choose a PNG, JPG, JPEG or WebP image.";
    }

    if (file.size > 2 * 1024 * 1024) {
      return "The logo must be 2 MB or smaller.";
    }

    return null;
  };

  // =====================================================
  // UPLOAD GLOBAL DRIVEPRO-SA LOGO
  // =====================================================

  const handleLogoUpload = async () => {
    if (!isSystemAdministrator) {
      setErrorMessage(
        "Only the System Administrator can change the main DrivePro-SA logo."
      );
      return;
    }

    if (!selectedLogo) {
      setErrorMessage("Please select an image file first.");
      return;
    }

    const validationError = validateLogo(selectedLogo);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setLogoUploading(true);
      setMessage("");
      setErrorMessage("");

      const formData = new FormData();
      formData.append("logo", selectedLogo);

      const response = await api.post("/upload/app-logo", formData);

      const uploadedPath = response.data?.path;

      if (!uploadedPath) {
        throw new Error(
          "The server did not return the uploaded logo path."
        );
      }

      await api.put("/app-logo", {
        appLogo: uploadedPath,
      });

      setAppLogo(uploadedPath);
      setSelectedLogo(null);

      setMessage(
        "Main DrivePro-SA logo uploaded and saved successfully."
      );

      window.dispatchEvent(new Event("appLogoChanged"));
    } catch (error: any) {
      console.error("Logo upload error:", error);

      setErrorMessage(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to upload the main logo."
      );
    } finally {
      setLogoUploading(false);
    }
  };

  // =====================================================
  // SUBMIT SCHOOL LOGO FOR APPROVAL
  // =====================================================

  const handleSchoolLogoSubmit = async () => {
    if (isSystemAdministrator) {
      setErrorMessage(
        "The System Administrator manages the main platform logo, not school submissions."
      );
      return;
    }

    if (logoRequest?.status === "Pending") {
      setErrorMessage(
        "Your school already has a logo awaiting approval."
      );
      return;
    }

    if (!selectedSchoolLogo) {
      setErrorMessage("Please select your school logo first.");
      return;
    }

    const validationError = validateLogo(selectedSchoolLogo);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      setSchoolLogoUploading(true);
      setMessage("");
      setErrorMessage("");

      const formData = new FormData();
      formData.append("logo", selectedSchoolLogo);

      const response = await api.post(
        "/upload/my-school-logo",
        formData
      );

      setSelectedSchoolLogo(null);

      setMessage(
        response.data?.message ||
          "Your school logo has been submitted for approval."
      );

      await loadSettings();
    } catch (error: any) {
      console.error("School logo submission error:", error);

      setErrorMessage(
        error?.response?.data?.message ||
          "Failed to submit your school logo."
      );
    } finally {
      setSchoolLogoUploading(false);
    }
  };

  // =====================================================
  // LOADING SCREEN
  // =====================================================

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          py: 8,
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // =====================================================
  // MAIN SETTINGS SCREEN
  // =====================================================

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        width: "100%",
        maxWidth: "1200px",
        mx: "auto",
        boxSizing: "border-box",
      }}
    >
      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h4" fontWeight="bold">
            ⚙️ Settings
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Manage your driving school information, logo, prices and lesson packages.
          </Typography>
        </CardContent>
      </Card>

      {message && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {message}
        </Alert>
      )}

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {errorMessage}
        </Alert>
      )}

      {/* =================================================
          GLOBAL PLATFORM LOGO - SYSTEM ADMIN ONLY
      ================================================= */}

      {isSystemAdministrator && (
        <Card sx={{ mb: 3, borderRadius: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold">
              Main DrivePro-SA Logo
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 3,
                flexWrap: "wrap",
              }}
            >
              <Box
                sx={{
                  width: 180,
                  height: 120,
                  border: "1px dashed",
                  borderColor: "divider",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 1,
                }}
              >
                {(previewUrl || getLogoUrl(appLogo)) ? (
                  <Box
                    component="img"
                    src={previewUrl || getLogoUrl(appLogo)}
                    alt="Main DrivePro-SA logo"
                    sx={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <Typography color="text.secondary">
                    No saved main logo
                  </Typography>
                )}
              </Box>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                }}
              >
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                >
                  Choose Main Logo

                  <input
                    hidden
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (file) {
                        setSelectedLogo(file);
                        setMessage("");
                        setErrorMessage("");
                      }

                      event.target.value = "";
                    }}
                  />
                </Button>

                <Typography variant="body2" color="text.secondary">
                  PNG, JPG, JPEG or WebP. Maximum 2 MB.
                </Typography>

                {selectedLogo && (
                  <Typography variant="body2">
                    {selectedLogo.name}
                  </Typography>
                )}

                <Button
                  variant="contained"
                  onClick={handleLogoUpload}
                  disabled={!selectedLogo || logoUploading}
                >
                  {logoUploading
                    ? "Uploading..."
                    : "Upload and Save Main Logo"}
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>
      )}

      {/* =================================================
          SCHOOL LOGO - SCHOOL ADMINISTRATOR ONLY
      ================================================= */}

      {!isSystemAdministrator && (
        <Card sx={{ mb: 3, borderRadius: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold">
              My Driving School Logo
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Submit your school's logo. The System Administrator must approve it before it becomes your active school logo.
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 3,
                flexWrap: "wrap",
              }}
            >
              <Box
                sx={{
                  width: 180,
                  height: 120,
                  border: "1px dashed",
                  borderColor: "divider",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 1,
                }}
              >
                {(schoolLogoPreview || getLogoUrl(schoolLogo)) ? (
                  <Box
                    component="img"
                    src={
                      schoolLogoPreview ||
                      getLogoUrl(schoolLogo)
                    }
                    alt="Current school logo"
                    sx={{
                      maxWidth: "100%",
                      maxHeight: "100%",
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <Typography color="text.secondary">
                    No active school logo
                  </Typography>
                )}
              </Box>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                  flex: 1,
                  minWidth: 220,
                }}
              >
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                  disabled={
                    schoolLogoUploading ||
                    logoRequest?.status === "Pending"
                  }
                >
                  Choose School Logo

                  <input
                    hidden
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];

                      if (file) {
                        const validationError = validateLogo(file);

                        if (validationError) {
                          setErrorMessage(validationError);
                          setSelectedSchoolLogo(null);
                        } else {
                          setSelectedSchoolLogo(file);
                          setMessage("");
                          setErrorMessage("");
                        }
                      }

                      event.target.value = "";
                    }}
                  />
                </Button>

                <Typography variant="body2" color="text.secondary">
                  PNG, JPG, JPEG or WebP. Maximum 2 MB.
                </Typography>

                {selectedSchoolLogo && (
                  <Typography variant="body2">
                    Selected: {selectedSchoolLogo.name}
                  </Typography>
                )}

                <Button
                  variant="contained"
                  onClick={handleSchoolLogoSubmit}
                  disabled={
                    !selectedSchoolLogo ||
                    schoolLogoUploading ||
                    logoRequest?.status === "Pending"
                  }
                >
                  {schoolLogoUploading
                    ? "Submitting..."
                    : "Submit Logo for Approval"}
                </Button>
              </Box>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Typography fontWeight="bold" sx={{ mb: 1 }}>
              Logo Approval Status
            </Typography>

            {!logoRequest ? (
              <Alert severity="info">
                You have not submitted a school logo for approval yet.
              </Alert>
            ) : (
              <>
                {logoRequest.status === "Pending" && (
                  <Alert severity="warning">
                    Your school logo is awaiting System Administrator approval.
                    Your existing active logo will remain unchanged until approval.
                  </Alert>
                )}

                {logoRequest.status === "Approved" && (
                  <Alert severity="success">
                    Your latest school logo submission has been approved.
                  </Alert>
                )}

                {logoRequest.status === "Rejected" && (
                  <Alert severity="error">
                    Your latest school logo submission was rejected.
                    {logoRequest.rejection_reason && (
                      <Typography sx={{ mt: 1 }}>
                        Reason: {logoRequest.rejection_reason}
                      </Typography>
                    )}
                  </Alert>
                )}

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  Submission date:{" "}
                  {logoRequest.submitted_at
                    ? new Date(logoRequest.submitted_at).toLocaleString()
                    : "Not available"}
                </Typography>

                {logoRequest.reviewed_at && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Review date:{" "}
                    {new Date(logoRequest.reviewed_at).toLocaleString()}
                  </Typography>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* =================================================
          SCHOOL INFORMATION
      ================================================= */}

      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            Driving School Information
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Only the driving school name is required. All other information is optional.
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Driving School Name"
                value={settings.schoolName}
                onChange={(e) =>
                  handleChange("schoolName", e.target.value)
                }
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Business / Registration Number (Optional)"
                value={settings.registrationNumber}
                onChange={(e) =>
                  handleChange("registrationNumber", e.target.value)
                }
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Phone Number (Optional)"
                value={settings.phone}
                onChange={(e) =>
                  handleChange("phone", e.target.value)
                }
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="email"
                label="Email Address (Optional)"
                value={settings.email}
                onChange={(e) =>
                  handleChange("email", e.target.value)
                }
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Business Address (Optional)"
                value={settings.address}
                onChange={(e) =>
                  handleChange("address", e.target.value)
                }
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =================================================
          DEFAULT LESSON SETTINGS
      ================================================= */}

      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
            Default Lesson Settings
          </Typography>

          <Typography color="text.secondary" sx={{ mb: 3 }}>
            These values can remain at their defaults if your school does not use them.
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="number"
                label="Default Lesson Duration (minutes)"
                value={settings.defaultLessonDuration}
                onChange={(e) =>
                  handleChange(
                    "defaultLessonDuration",
                    Number(e.target.value)
                  )
                }
                slotProps={{
                  htmlInput: { min: 15, max: 480, step: 15 },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                type="number"
                label="Default Lesson Price (R)"
                value={settings.defaultLessonPrice}
                onChange={(e) =>
                  handleChange(
                    "defaultLessonPrice",
                    Number(e.target.value)
                  )
                }
                slotProps={{
                  htmlInput: { min: 0, max: 1000000, step: 50 },
                }}
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* =================================================
          LESSON AND SERVICE PRICES
      ================================================= */}

      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
            Lesson and Service Prices
          </Typography>

          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Set individual lesson prices and durations. You can leave unused services at zero.
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={2}>
            {lessonPackages.map((item) => (
              <Grid key={item.code} size={{ xs: 12, md: 6 }}>
                <Card variant="outlined" sx={{ height: "100%", borderRadius: 2 }}>
                  <CardContent>
                    <Typography fontWeight="bold" sx={{ mb: 2 }}>
                      {item.name}
                    </Typography>

                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth
                          type="number"
                          label="Price per lesson (R)"
                          value={item.price}
                          onChange={(e) =>
                            handleServiceChange(
                              item.code,
                              "price",
                              e.target.value
                            )
                          }
                          slotProps={{
                            htmlInput: {
                              min: 0,
                              max: 1000000,
                              step: 1,
                            },
                          }}
                        />
                      </Grid>

                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth
                          type="number"
                          label="Duration (minutes)"
                          value={item.duration}
                          onChange={(e) =>
                            handleServiceChange(
                              item.code,
                              "duration",
                              e.target.value
                            )
                          }
                          slotProps={{
                            htmlInput: {
                              min: 15,
                              max: 480,
                              step: 15,
                            },
                          }}
                        />
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* =================================================
          REDESIGNED DRIVING LESSON PACKAGE BUILDER
      ================================================= */}

      <Card sx={{ mb: 3, borderRadius: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="h5" fontWeight="bold" sx={{ mb: 1 }}>
            Driving Lesson Package Builder
          </Typography>

          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Create and manage lesson packages for different vehicle licence
            codes. Set your own package names, lesson quantities and prices.
          </Typography>

          <Alert severity="info" sx={{ mb: 3 }}>
            Select the correct vehicle code for each package. Extra services are optional.
          </Alert>

          {lessonPackages.map((service) => {
            const packages = fixedPackages
              .map((item, index) => ({
                ...item,
                originalIndex: index,
              }))
              .filter((item) => item.service_code === service.code);

            return (
              <Box
                key={service.code}
                sx={{
                  mb: 4,
                  p: { xs: 2, md: 3 },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                  backgroundColor: "background.paper",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: { xs: "flex-start", md: "center" },
                    flexDirection: { xs: "column", md: "row" },
                    gap: 2,
                    mb: 3,
                  }}
                >
                  <Box>
                    <Typography variant="h6" fontWeight="bold">
                      {service.name}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {packages.length} package(s) created
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {vehicleOptions.map((vehicle) => (
                      <Button
                        key={vehicle.value}
                        variant="outlined"
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() =>
                          addFixedPackage(service.code, vehicle.value)
                        }
                      >
                        {vehicle.label}
                      </Button>
                    ))}
                  </Box>
                </Box>

                {packages.length === 0 ? (
                  <Box
                    sx={{
                      p: 3,
                      textAlign: "center",
                      border: "1px dashed",
                      borderColor: "divider",
                      borderRadius: 2,
                      backgroundColor: "action.hover",
                    }}
                  >
                    <Typography color="text.secondary">
                      No packages created yet.
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      Use the buttons above to create a Code 8, Code 10 or Code 14 package.
                    </Typography>
                  </Box>
                ) : (
                  <Grid container spacing={2}>
                    {packages.map((item) => (
                      <Grid
                        key={`${service.code}-${item.originalIndex}`}
                        size={{ xs: 12 }}
                      >
                        <Card
                          variant="outlined"
                          sx={{
                            borderRadius: 2,
                            overflow: "hidden",
                          }}
                        >
                          <Box
                            sx={{
                              px: 2,
                              py: 1.5,
                              backgroundColor: "action.hover",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 1,
                              flexWrap: "wrap",
                            }}
                          >
                            <Typography fontWeight="bold">
                              {item.package_name}
                            </Typography>

                            <Button
                              color="error"
                              variant="outlined"
                              size="small"
                              startIcon={<DeleteIcon />}
                              onClick={() =>
                                removeFixedPackage(item.originalIndex)
                              }
                            >
                              Remove Package
                            </Button>
                          </Box>

                          <CardContent>
                            <Grid container spacing={2}>
                              <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                  fullWidth
                                  label="Package Name"
                                  value={item.package_name}
                                  onChange={(e) =>
                                    handleFixedPackageChange(
                                      item.originalIndex,
                                      "package_name",
                                      e.target.value
                                    )
                                  }
                                />
                              </Grid>

                              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <TextField
                                  fullWidth
                                  select
                                  label="Vehicle Licence Code"
                                  value={item.vehicle_code}
                                  onChange={(e) =>
                                    handleFixedPackageChange(
                                      item.originalIndex,
                                      "vehicle_code",
                                      e.target.value
                                    )
                                  }
                                >
                                  {vehicleOptions.map((vehicle) => (
                                    <MenuItem
                                      key={vehicle.value}
                                      value={vehicle.value}
                                    >
                                      {vehicle.label}
                                    </MenuItem>
                                  ))}
                                </TextField>
                              </Grid>

                              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <TextField
                                  fullWidth
                                  select
                                  label="Number of Lessons"
                                  value={item.lesson_count}
                                  onChange={(e) =>
                                    handleFixedPackageChange(
                                      item.originalIndex,
                                      "lesson_count",
                                      Number(e.target.value)
                                    )
                                  }
                                >
                                  {[5, 10, 15].map((count) => (
                                    <MenuItem key={count} value={count}>
                                      {count} Lessons
                                    </MenuItem>
                                  ))}

                                  {[5, 10, 15].includes(item.lesson_count)
                                    ? null
                                    : (
                                      <MenuItem value={item.lesson_count}>
                                        {item.lesson_count} Lessons (Existing)
                                      </MenuItem>
                                    )}
                                </TextField>
                              </Grid>

                              <Grid size={{ xs: 12 }}>
                                <Divider sx={{ my: 1 }} />

                                <Typography fontWeight="bold" sx={{ mb: 1 }}>
                                  Included Services
                                </Typography>

                                <Grid container spacing={1}>
                                  {serviceOptions.map((option) => (
                                    <Grid
                                      key={option.value}
                                      size={{ xs: 6, sm: 3 }}
                                    >
                                      <FormControlLabel
                                        control={
                                          <Checkbox
                                            checked={(
                                              item.included_services || []
                                            ).includes(option.value)}
                                            onChange={(e) =>
                                              toggleIncludedService(
                                                item.originalIndex,
                                                option.value,
                                                e.target.checked
                                              )
                                            }
                                          />
                                        }
                                        label={option.label}
                                      />
                                    </Grid>
                                  ))}
                                </Grid>
                              </Grid>

                              <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                  fullWidth
                                  type="number"
                                  label="Total Package Price (R)"
                                  value={item.total_price}
                                  onChange={(e) =>
                                    handleFixedPackageChange(
                                      item.originalIndex,
                                      "total_price",
                                      e.target.value === ""
                                        ? 0
                                        : Number(e.target.value)
                                    )
                                  }
                                  slotProps={{
                                    htmlInput: {
                                      min: 0,
                                      max: 1000000,
                                      step: 1,
                                    },
                                  }}
                                />
                              </Grid>

                              <Grid
                                size={{ xs: 12, md: 6 }}
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: {
                                    xs: "flex-start",
                                    md: "flex-end",
                                  },
                                }}
                              >
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  {item.lesson_count} lessons ·{" "}
                                  {vehicleOptions.find(
                                    (v) => v.value === item.vehicle_code
                                  )?.label || "Vehicle not selected"}
                                </Typography>
                              </Grid>
                            </Grid>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>
            );
          })}
        </CardContent>
      </Card>

      {/* =================================================
          SAVE BUTTON
      ================================================= */}

      <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 3 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Settings and Prices"}
        </Button>
      </Box>
    </Box>
  );
}
