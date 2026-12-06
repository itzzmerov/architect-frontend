import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LineChart, PieChart, BarChart } from "react-native-gifted-charts";
import AdminHeader from "../../components/AdminHeader";
import AdminSideDrawer from "../../components/AdminSideDrawer";
import api from "../../utils/api";

const { width } = Dimensions.get("window");

export default function AdminDashboardScreen() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get("projects/admin/dashboard/");
      setData(response.data);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
        <AdminSideDrawer
          visible={drawerVisible}
          onClose={() => setDrawerVisible(false)}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22B8B2" />
        </View>
      </SafeAreaView>
    );
  }

  // Chart Colors
  const colors = [
    "#22B8B2",
    "#3B82F6",
    "#F59E0B",
    "#10B981",
    "#EF4444",
    "#8B5CF6",
    "#6B7280",
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <AdminHeader onMenuPress={() => setDrawerVisible(true)} />
      <AdminSideDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>Dashboard</Text>
        <Text style={styles.pageSubtitle}>
          Overview of ARchitect platform analytics
        </Text>

        {/* 1. Total Users & 5. Completion Rate (KPI Cards) */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Total Users</Text>
            <Text style={styles.kpiValue}>{data?.total_users || 0}</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Completion Rate</Text>
            <Text style={[styles.kpiValue, { color: "#10B981" }]}>
              {data?.completion_rate || 0}%
            </Text>
          </View>
        </View>

        {/* 2. User Growth (Line Chart) */}
        <ChartCard title="User Growth (Last 30 Days)">
          <LineChart
            data={
              data?.user_growth_chart?.map((item: any) => ({
                value: item.count,
                label: item.date,
              })) || []
            }
            color="#22B8B2"
            thickness={3}
            hideDataPoints={false}
            dataPointsColor="#22B8B2"
            dataPointsRadius={5}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor="#E5E7EB"
            hideRules
            width={width - 80}
          />
        </ChartCard>

        {/* 3. Projects by Status (Donut Chart) */}
        <ChartCard title="Projects by Status">
          <PieChart
            donut
            innerRadius={60}
            radius={90}
            data={
              data?.projects_by_status?.map((item: any, index: number) => ({
                value: item.count,
                color: colors[index % colors.length],
                label: item.status,
              })) || []
            }
            sectionAutoFocus
            centerLabelComponent={() => (
              <View style={styles.pieCenter}>
                <Text style={styles.pieCenterText}>
                  {data?.projects_by_status?.reduce(
                    (a: number, b: any) => a + b.count,
                    0,
                  ) || 0}
                </Text>
                <Text style={styles.pieCenterLabel}>Total</Text>
              </View>
            )}
          />
          <View style={styles.legendContainer}>
            {data?.projects_by_status?.map((item: any, index: number) => (
              <View key={item.status} style={styles.legendItem}>
                <View
                  style={[
                    styles.legendColor,
                    { backgroundColor: colors[index % colors.length] },
                  ]}
                />
                <Text style={styles.legendText}>
                  {item.status} ({item.count})
                </Text>
              </View>
            ))}
          </View>
        </ChartCard>

        {/* 4. Project Activity (Bar Chart) */}
        <ChartCard title="Project Activity (Last 6 Months)">
          <BarChart
            data={
              data?.project_activity?.map((item: any) => ({
                value: item.created,
                label: item.month.split(" ")[0],
                secondaryValue: item.completed,
                frontColor: "#3B82F6",
                secondaryFrontColor: "#22B8B2",
              })) || []
            }
            barWidth={12}
            spacing={20}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor="#E5E7EB"
            hideRules
            width={width - 80}
            showFractionalValues
            noOfSections={4}
          />
          <View style={styles.legendContainer}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendColor, { backgroundColor: "#3B82F6" }]}
              />
              <Text style={styles.legendText}>Created</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendColor, { backgroundColor: "#22B8B2" }]}
              />
              <Text style={styles.legendText}>Completed</Text>
            </View>
          </View>
        </ChartCard>

        {/* 🔧 6. Most Active Designers (Data Table) */}
        <ChartCard title="Top 5 Active Designers">
          <View style={styles.tableHeader}>
            <Text
              style={[
                styles.tableHeaderText,
                { flex: 0.5, textAlign: "center" },
              ]}
            >
              Rank
            </Text>
            <Text
              style={[styles.tableHeaderText, { flex: 2, textAlign: "left" }]}
            >
              Designer
            </Text>
            <Text
              style={[styles.tableHeaderText, { flex: 1, textAlign: "right" }]}
            >
              Projects
            </Text>
          </View>

          {data?.top_designers?.length > 0 ? (
            data.top_designers.map((item: any, index: number) => (
              <View key={index} style={styles.tableRow}>
                <Text
                  style={[
                    styles.tableCell,
                    {
                      flex: 0.5,
                      textAlign: "center",
                      fontFamily: "Inter-SemiBold",
                      color: "#22B8B2",
                    },
                  ]}
                >
                  #{index + 1}
                </Text>
                <Text
                  style={[styles.tableCell, { flex: 2, textAlign: "left" }]}
                >
                  {item.name}
                </Text>
                <Text
                  style={[
                    styles.tableCell,
                    {
                      flex: 1,
                      textAlign: "right",
                      fontFamily: "Inter-SemiBold",
                    },
                  ]}
                >
                  {item.projects}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.tableRow}>
              <Text
                style={[
                  styles.tableCell,
                  { flex: 1, textAlign: "center", color: "#6B7280" },
                ]}
              >
                No active designers yet
              </Text>
            </View>
          )}
        </ChartCard>

        {/* 7. 3D Model Activity (Area Chart) */}
        <ChartCard title="3D Model Uploads">
          <LineChart
            areaChart
            data={
              data?.model_activity?.map((item: any) => ({
                value: item.uploads,
                label: item.date.split(" ")[0],
              })) || []
            }
            color="#8B5CF6"
            startFillColor="rgba(139, 92, 246, 0.3)"
            endFillColor="rgba(139, 92, 246, 0.0)"
            startOpacity={0.9}
            endOpacity={0.1}
            thickness={3}
            hideDataPoints={false}
            dataPointsColor="#8B5CF6"
            dataPointsRadius={5}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor="#E5E7EB"
            hideRules
            width={width - 80}
          />
        </ChartCard>

        {/* 8. Average Project Duration */}
        <View style={styles.durationCard}>
          <Text style={styles.durationLabel}>Avg. Project Duration</Text>
          <Text style={styles.durationValue}>
            {data?.avg_project_duration || 0} Days
          </Text>
          <Text style={styles.durationSubtext}>
            From acceptance to completion
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Reusable Chart Card Component
const ChartCard = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <View style={styles.chartCard}>
    <Text style={styles.chartTitle}>{title}</Text>
    {children}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 20,
  },

  kpiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  kpiCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  kpiLabel: {
    fontSize: 13,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 28,
    fontFamily: "Montserrat-ExtraBold",
    color: "#22B8B2",
  },

  chartCard: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontFamily: "Inter-SemiBold",
    color: "#111827",
    marginBottom: 15,
  },

  pieCenter: { justifyContent: "center", alignItems: "center" },
  pieCenterText: {
    fontSize: 22,
    fontFamily: "Montserrat-ExtraBold",
    color: "#111827",
  },
  pieCenterLabel: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#6B7280",
  },

  legendContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 15,
    justifyContent: "center",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
    marginBottom: 5,
  },
  legendColor: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 12, fontFamily: "Inter-Regular", color: "#6B7280" },

  // 🔧 NEW: Table Styles
  tableHeader: {
    flexDirection: "row",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    marginBottom: 5,
  },
  tableHeaderText: {
    fontSize: 12,
    fontFamily: "Inter-SemiBold",
    color: "#6B7280",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  tableCell: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#111827",
  },

  durationCard: {
    backgroundColor: "#1F3A5F",
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
  },
  durationLabel: {
    fontSize: 14,
    fontFamily: "Inter-Regular",
    color: "#FFFFFF",
    opacity: 0.8,
  },
  durationValue: {
    fontSize: 36,
    fontFamily: "Montserrat-ExtraBold",
    color: "#22B8B2",
    marginVertical: 8,
  },
  durationSubtext: {
    fontSize: 12,
    fontFamily: "Inter-Regular",
    color: "#FFFFFF",
    opacity: 0.6,
  },
});
