# City-only eight-view redesign

The playable world opens directly inside a continuous city: roads, towers, traffic, shops, and urban ground replace the surrounding village houses and rural streamed chunks. Sprunki characters remain 2D but choose one of eight visibly distinct 45-degree views relative to the camera. Idle characters stay still; movement and performance retain animation. Traffic uses generated photorealistic transparent vehicle cutouts mounted on invisible collision bodies.

The selected approach preserves the current Three.js architecture and replaces its visible assets and spawn composition, avoiding a full engine rewrite. Generated assets are local project files with no external runtime dependency.
