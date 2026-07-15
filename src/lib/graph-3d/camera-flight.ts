// 相机飞行工具
// 沿路径节点生成平滑 Bezier 曲线，逐帧更新 camera.position + camera.lookAt

/**
 * 生成 Catmull-Rom 平滑曲线上的点
 * 用于相机沿路径节点飞行
 *
 * @param points 路径上的关键点 [{x,y,z}]
 * @param segments 每段曲线的分割数（越大越平滑）
 * @returns 平滑曲线上的所有点
 */
export function generateSmoothPath(
  points: { x: number; y: number; z: number }[],
  segments: number = 30
): { x: number; y: number; z: number }[] {
  if (points.length < 2) return points;
  if (points.length === 2) {
    // 两点之间线性插值
    const result: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      result.push({
        x: points[0].x + (points[1].x - points[0].x) * t,
        y: points[0].y + (points[1].y - points[0].y) * t,
        z: points[0].z + (points[1].z - points[0].z) * t,
      });
    }
    return result;
  }

  // Catmull-Rom 样条插值
  const result: { x: number; y: number; z: number }[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    for (let j = 0; j < segments; j++) {
      const t = j / segments;
      const t2 = t * t;
      const t3 = t2 * t;

      // Catmull-Rom 公式
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const z =
        0.5 *
        (2 * p1.z +
          (-p0.z + p2.z) * t +
          (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
          (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);

      result.push({ x, y, z });
    }
  }

  // 添加最后一个点
  result.push(points[points.length - 1]);
  return result;
}

/**
 * 缓动函数：ease-in-out
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * 执行相机飞行动画
 *
 * @param camera Three.js 相机对象
 * @param controls OrbitControls 对象（用于更新 lookAt）
 * @param pathPoints 飞行路径上的点（含相机位置和目标点）
 * @param duration 总时长（毫秒）
 * @param onUpdate 每帧回调
 * @param onComplete 完成回调
 * @returns 取消函数
 */
export function cameraFlight(
  camera: { position: { x: number; y: number; z: number } },
  controls: { target: { x: number; y: number; z: number }; update: () => void },
  pathPoints: {
    cameraPos: { x: number; y: number; z: number };
    lookAt: { x: number; y: number; z: number };
  }[],
  duration: number,
  onUpdate?: () => void,
  onComplete?: () => void
): () => void {
  if (pathPoints.length === 0) {
    onComplete?.();
    return () => {};
  }

  // 生成平滑的相机位置路径
  const cameraPositions = generateSmoothPath(
    pathPoints.map((p) => p.cameraPos)
  );
  const lookAtPoints = generateSmoothPath(
    pathPoints.map((p) => p.lookAt)
  );

  // 确保两个数组长度一致
  const totalSteps = Math.max(cameraPositions.length, lookAtPoints.length);

  let cancelled = false;
  const startTime = performance.now();

  const animate = (now: number) => {
    if (cancelled) return;

    const elapsed = now - startTime;
    const rawProgress = Math.min(elapsed / duration, 1);
    const progress = easeInOutCubic(rawProgress);

    const idx = Math.floor(progress * (totalSteps - 1));
    const safeIdx = Math.min(idx, totalSteps - 1);

    const camPos = cameraPositions[Math.min(safeIdx, cameraPositions.length - 1)];
    const lookAt = lookAtPoints[Math.min(safeIdx, lookAtPoints.length - 1)];

    if (camPos) {
      camera.position.x = camPos.x;
      camera.position.y = camPos.y;
      camera.position.z = camPos.z;
    }
    if (lookAt) {
      controls.target.x = lookAt.x;
      controls.target.y = lookAt.y;
      controls.target.z = lookAt.z;
    }
    controls.update();
    onUpdate?.();

    if (rawProgress < 1) {
      requestAnimationFrame(animate);
    } else {
      onComplete?.();
    }
  };

  requestAnimationFrame(animate);

  return () => {
    cancelled = true;
  };
}
