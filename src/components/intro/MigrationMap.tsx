"use client";

import * as React from "react";
import { MapPin, Plus, Trash2, Edit2, Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// 类型定义
import type {
  MapContainer as MapContainerType,
  TileLayer as TileLayerType,
  Marker as MarkerType,
  Popup as PopupType,
  Polyline as PolylineType,
} from "react-leaflet";
import type L from "leaflet";

// 懒加载组件状态
type LeafletModule = typeof import("react-leaflet") & {
  L: typeof import("leaflet");
};

export interface MigrationPoint {
  id: string;
  place: string;
  year?: number;
  year_display?: string;
  lat: number;
  lng: number;
  description?: string;
}

interface MigrationMapProps {
  points: MigrationPoint[];
  editable?: boolean;
  onChanged?: (points: MigrationPoint[]) => void;
}

// 自定义中式风格图标颜色
const ICON_COLORS = {
  start: "#8B2500", // 朱红
  middle: "#B87333", // 古铜
  end: "#2D5016", // 松柏绿
};

/**
 * 迁徙路线地图
 * Leaflet + OpenStreetMap
 * 支持添加/删除/编辑节点
 */
export function MigrationMap({ points, editable = false, onChanged }: MigrationMapProps) {
  const [leafletMod, setLeafletMod] = React.useState<LeafletModule | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [addingNew, setAddingNew] = React.useState(false);
  const [newPoint, setNewPoint] = React.useState<Omit<MigrationPoint, "id">>({
    place: "",
    lat: 35.8617,
    lng: 104.1954,
  });
  const [editForm, setEditForm] = React.useState<MigrationPoint | null>(null);

  // 客户端动态加载 Leaflet
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [rl, leaflet] = await Promise.all([
          import("react-leaflet"),
          import("leaflet"),
        ]);
        // 加载 CSS
        await import("leaflet/dist/leaflet.css");
        if (mounted) {
          setLeafletMod({ ...rl, L: leaflet.default } as LeafletModule);
        }
      } catch (e) {
        console.error("Leaflet 加载失败:", e);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // 创建图标
  const createIcon = React.useCallback(
    (color: string) => {
      if (!leafletMod?.L) return null;
      return leafletMod.L.divIcon({
        className: "custom-div-icon",
        html: `<div style="background-color:${color};width:14px;height:14px;border-radius:50%;border:2px solid #F5F0E8;box-shadow:0 0 4px rgba(0,0,0,0.4);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
    },
    [leafletMod]
  );

  // 计算地图中心点
  const mapCenter = React.useMemo<[number, number]>(() => {
    if (points.length === 0) return [35.8617, 104.1954];
    const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const avgLng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;
    return [avgLat, avgLng];
  }, [points]);

  // 迁徙路线连线
  const polylinePositions = React.useMemo<[number, number][]>(() => {
    return points
      .slice()
      .sort((a, b) => (a.year ?? 0) - (b.year ?? 0))
      .map((p) => [p.lat, p.lng]);
  }, [points]);

  const handleAddPoint = () => {
    if (!newPoint.place || !onChanged) return;
    const point: MigrationPoint = {
      ...newPoint,
      id: `point-${Date.now()}`,
    };
    onChanged([...points, point]);
    setAddingNew(false);
    setNewPoint({ place: "", lat: 35.8617, lng: 104.1954 });
  };

  const handleDeletePoint = (id: string) => {
    if (!onChanged) return;
    onChanged(points.filter((p) => p.id !== id));
  };

  const handleStartEdit = (point: MigrationPoint) => {
    setEditingId(point.id);
    setEditForm({ ...point });
  };

  const handleSaveEdit = () => {
    if (!editForm || !onChanged) return;
    onChanged(points.map((p) => (p.id === editForm.id ? editForm : p)));
    setEditingId(null);
    setEditForm(null);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  // Leaflet 尚未加载
  if (!leafletMod) {
    return (
      <div className="flex items-center justify-center h-[60vh] border border-border rounded-lg">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup, Polyline } = leafletMod;

  return (
    <div className="space-y-4">
      {/* 地图 */}
      <div className="relative w-full h-[60vh] border border-border rounded-lg overflow-hidden">
        <MapContainer
          center={mapCenter}
          zoom={5}
          style={{ width: "100%", height: "100%" }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />

          {/* 迁徙节点 */}
          {points.map((point, idx) => {
            const color =
              idx === 0
                ? ICON_COLORS.start
                : idx === points.length - 1
                ? ICON_COLORS.end
                : ICON_COLORS.middle;
            const icon = createIcon(color);
            if (!icon) return null;
            return (
              <Marker key={point.id} position={[point.lat, point.lng]} icon={icon}>
                <Popup>
                  <div className="font-serif">
                    <p className="font-bold text-sm">{point.place}</p>
                    {point.year && (
                      <p className="text-xs text-muted-foreground">
                        {point.year_display || `${point.year}年`}
                      </p>
                    )}
                    {point.description && (
                      <p className="text-xs mt-1">{point.description}</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* 迁徙路线连线 */}
          {polylinePositions.length > 1 && (
            <Polyline
              positions={polylinePositions}
              pathOptions={{
                color: "#8B2500",
                weight: 3,
                opacity: 0.7,
                dashArray: "8,6",
              }}
            />
          )}
        </MapContainer>

        {/* 图例 */}
        <div className="absolute bottom-4 right-4 z-[1000] bg-background/90 backdrop-blur-sm rounded-md border border-border px-3 py-2 text-xs shadow-md">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ICON_COLORS.start }} />
            迁徙起点
          </div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ICON_COLORS.middle }} />
            途经地
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ICON_COLORS.end }} />
            迁徙终点
          </div>
        </div>
      </div>

      {/* 编辑面板 */}
      {editable && (
        <div className="paper-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              迁徙节点列表
            </h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAddingNew(!addingNew)}
              disabled={addingNew}
            >
              <Plus className="h-4 w-4 mr-1" />
              添加节点
            </Button>
          </div>

          {/* 添加新节点表单 */}
          {addingNew && (
            <div className="border border-border rounded-md p-3 space-y-2 bg-muted/5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">地点名称</Label>
                  <Input
                    className="h-8 text-sm"
                    placeholder="如：河南固始"
                    value={newPoint.place}
                    onChange={(e) =>
                      setNewPoint({ ...newPoint, place: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">年份</Label>
                  <Input
                    className="h-8 text-sm"
                    type="number"
                    placeholder="如：1368"
                    value={newPoint.year ?? ""}
                    onChange={(e) =>
                      setNewPoint({
                        ...newPoint,
                        year: e.target.value ? parseInt(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">纬度</Label>
                  <Input
                    className="h-8 text-sm"
                    type="number"
                    step="0.0001"
                    value={newPoint.lat}
                    onChange={(e) =>
                      setNewPoint({ ...newPoint, lat: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">经度</Label>
                  <Input
                    className="h-8 text-sm"
                    type="number"
                    step="0.0001"
                    value={newPoint.lng}
                    onChange={(e) =>
                      setNewPoint({ ...newPoint, lng: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">年份显示（农历/纪年）</Label>
                <Input
                  className="h-8 text-sm"
                  placeholder="如：洪武元年"
                  value={newPoint.year_display ?? ""}
                  onChange={(e) =>
                    setNewPoint({ ...newPoint, year_display: e.target.value || undefined })
                  }
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAddPoint}>
                  <Check className="h-4 w-4 mr-1" />
                  确认添加
                </Button>
                <Button size="sm" variant="outline" onClick={() => setAddingNew(false)}>
                  <X className="h-4 w-4 mr-1" />
                  取消
                </Button>
              </div>
            </div>
          )}

          {/* 节点列表 */}
          <div className="space-y-2">
            {points.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">
                暂无迁徙节点，点击「添加节点」开始记录家族迁徙路线
              </p>
            )}
            {points.map((point, idx) => (
              <div
                key={point.id}
                className="flex items-center justify-between border border-border rounded-md p-2 text-sm"
              >
                {editingId === point.id && editForm ? (
                  <div className="flex-1 space-y-1">
                    <Input
                      className="h-7 text-xs"
                      value={editForm.place}
                      onChange={(e) => setEditForm({ ...editForm, place: e.target.value })}
                    />
                    <div className="flex gap-1">
                      <Input
                        className="h-7 text-xs"
                        type="number"
                        placeholder="年份"
                        value={editForm.year ?? ""}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            year: e.target.value ? parseInt(e.target.value) : undefined,
                          })
                        }
                      />
                      <Input
                        className="h-7 text-xs"
                        type="number"
                        step="0.0001"
                        placeholder="纬度"
                        value={editForm.lat}
                        onChange={(e) =>
                          setEditForm({ ...editForm, lat: parseFloat(e.target.value) || 0 })
                        }
                      />
                      <Input
                        className="h-7 text-xs"
                        type="number"
                        step="0.0001"
                        placeholder="经度"
                        value={editForm.lng}
                        onChange={(e) =>
                          setEditForm({ ...editForm, lng: parseFloat(e.target.value) || 0 })
                        }
                      />
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" className="h-7" onClick={handleSaveEdit}>
                        <Check className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline" className="h-7" onClick={handleCancelEdit}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white font-bold",
                          idx === 0
                            ? "bg-vermilion"
                            : idx === points.length - 1
                            ? "bg-pine-green"
                            : "bg-bronze"
                        )}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-serif font-bold text-sm">{point.place}</p>
                        <p className="text-xs text-muted-foreground">
                          {point.year_display || (point.year ? `${point.year}年` : "年份未详")}
                          {" · "}
                          {point.lat.toFixed(2)}, {point.lng.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={() => handleStartEdit(point)}
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-destructive"
                        onClick={() => handleDeletePoint(point.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
