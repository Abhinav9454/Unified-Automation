import { Card, Col, Row, Skeleton } from "antd";

type PageSkeletonProps = {
  variant?: "dashboard" | "detail" | "table" | "split";
};

export function PageSkeleton({ variant = "detail" }: PageSkeletonProps) {
  if (variant === "dashboard") {
    return (
      <div className="page-skeleton">
        <div className="page-skeleton-hero">
          <Skeleton active title={{ width: "22%" }} paragraph={{ rows: 3, width: ["86%", "72%", "58%"] }} />
        </div>
        <Row gutter={[16, 16]}>
          {[0, 1, 2, 3].map((item) => (
            <Col xs={24} md={12} xl={6} key={item}>
              <Card className="page-skeleton-card">
                <Skeleton active paragraph={{ rows: 2, width: ["52%", "34%"] }} title={false} />
              </Card>
            </Col>
          ))}
        </Row>
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {[0, 1, 2].map((item) => (
            <Col xs={24} xl={8} key={item}>
              <Card className="page-skeleton-card">
                <Skeleton active paragraph={{ rows: 6 }} title={{ width: "40%" }} />
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    );
  }

  if (variant === "split") {
    return (
      <div className="page-skeleton">
        <div className="page-skeleton-header">
          <Skeleton active title={{ width: "24%" }} paragraph={{ rows: 1, width: ["34%"] }} />
        </div>
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={8}>
            <Card className="page-skeleton-card">
              <Skeleton active title={{ width: "44%" }} paragraph={{ rows: 8 }} />
            </Card>
          </Col>
          <Col xs={24} lg={16}>
            <Card className="page-skeleton-card">
              <Skeleton active title={{ width: "36%" }} paragraph={{ rows: 10 }} />
            </Card>
          </Col>
        </Row>
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className="page-skeleton">
        <div className="page-skeleton-header">
          <Skeleton active title={{ width: "26%" }} paragraph={{ rows: 1, width: ["30%"] }} />
        </div>
        <Card className="page-skeleton-card" style={{ marginBottom: 16 }}>
          <Skeleton active title={{ width: "20%" }} paragraph={{ rows: 3 }} />
        </Card>
        <Card className="page-skeleton-card">
          <Skeleton active title={false} paragraph={{ rows: 9 }} />
        </Card>
      </div>
    );
  }

  return (
    <div className="page-skeleton">
      <div className="page-skeleton-header">
        <Skeleton active title={{ width: "28%" }} paragraph={{ rows: 1, width: ["18%"] }} />
      </div>
      <Card className="page-skeleton-card" style={{ marginBottom: 16 }}>
        <Skeleton active title={false} paragraph={{ rows: 4 }} />
      </Card>
      <Card className="page-skeleton-card" style={{ marginBottom: 16 }}>
        <Skeleton active title={{ width: "20%" }} paragraph={{ rows: 5 }} />
      </Card>
      <Card className="page-skeleton-card">
        <Skeleton active title={{ width: "24%" }} paragraph={{ rows: 6 }} />
      </Card>
    </div>
  );
}
