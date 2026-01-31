import trimesh
import plotly.graph_objects as go
import numpy as np

# -------------------------------------------------
# Load NIH STL (viewer version)
# -------------------------------------------------
path = r"C:\Users\siona\OneDrive\Desktop\Siona\College\Mini_Project\LoveLace\VHM_Respiratory_Viewer_0_0_NIH3D.stl"


loaded = trimesh.load(path)

# Handle Scene vs Mesh
if isinstance(loaded, trimesh.Scene):
    meshes = [g for g in loaded.geometry.values()
              if isinstance(g, trimesh.Trimesh)]
    mesh = trimesh.util.concatenate(meshes)
else:
    mesh = loaded

print("Vertices:", mesh.vertices.shape)
print("Faces:", mesh.faces.shape)

# -------------------------------------------------
# Extract edges for wireframe
# -------------------------------------------------
edges = mesh.edges_unique
vertices = mesh.vertices

# Build line segments
x_lines = []
y_lines = []
z_lines = []

for edge in edges:
    for vertex_index in edge:
        x_lines.append(vertices[vertex_index][0])
        y_lines.append(vertices[vertex_index][1])
        z_lines.append(vertices[vertex_index][2])
    x_lines.append(None)
    y_lines.append(None)
    z_lines.append(None)

# -------------------------------------------------
# Plotly Wireframe Visualization
# -------------------------------------------------
fig = go.Figure(
    data=[
        go.Scatter3d(
            x=x_lines,
            y=y_lines,
            z=z_lines,
            mode="lines",
            line=dict(color="#9aa0a6", width=1),  # grey wireframe
            opacity=0.9
        )
    ]
)

fig.update_layout(
    title=dict(
        text="Wireframe Lung Model (NIH Reference)",
        x=0.5,
        font=dict(color="white")
    ),
    paper_bgcolor="#0f1117",
    plot_bgcolor="#0f1117",
    scene=dict(
        xaxis=dict(visible=False),
        yaxis=dict(visible=False),
        zaxis=dict(visible=False),
        aspectmode="data",
        camera=dict(eye=dict(x=2.2, y=1.8, z=1.0))
    ),
    margin=dict(l=0, r=0, t=50, b=0)
)

fig.show()
