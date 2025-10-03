let voxelOrientation = { x: 0.0, y: 0.0 };
let deltaTime = 0.0;
let dragActive = false;

const modalMenus = [
	"table",
	"dimensions",
	"display",
	"help",
];

main();

function main() {
	// Data
	const vertSrc = `#version 300 es
		in vec4 aPos;
		in vec3 aNormal;

		uniform mat4 uNormal;
		uniform mat4 uModelView;
		uniform mat4 uProjection;

		out mediump vec3 light;
		out mediump float red;

		void main() {
			// Position
			vec4 pos = aPos;
			float index = float(gl_InstanceID);
			float scale = 3.0;
			float fGridLength = 16.0;
			int iGridLength = 16;

			pos.x += mod(index, fGridLength) * scale;
			pos.y += float((gl_InstanceID / iGridLength) % iGridLength) * scale;
			pos.z += float((gl_InstanceID / iGridLength) / iGridLength) * scale;
			pos.w = 1.0;

			pos.xyz += vec3(((-fGridLength * scale) / 2.0) + 0.5);

			gl_Position = uProjection * uModelView * pos;

			// Light
			highp vec3 ambientLight = vec3(0.3, 0.3, 0.3);
			highp vec3 directionalLightColor = vec3(1.0, 1.0, 1.0);
			highp vec3 directionalVector = normalize(vec3(0.85, 0.8, 0.75));
			highp vec4 transformedNormal = uNormal * vec4(aNormal, 1.0);
			highp float directional = max(dot(transformedNormal.xyz, directionalVector), 0.0);

			light = ambientLight + (directionalLightColor * directional);
			red = 
				sin(pos.x / 6.0) * 3.0 +
				sin(pos.y / 6.0) * 3.0 +
				sin(pos.z / 6.0) * 3.0;
		}
	`;

	const fragSrc = `#version 300 es
		in mediump vec3 light;
		in mediump float red;
		out mediump vec4 fragColor;
		void main() {
			mediump vec3 color = vec3(red, 0.33 + red / 2.0, 0.33 + red / 2.0);
			fragColor = vec4(color * light, 0.2) * 1.0;
		}
	`;

	const vertices = [
		// Front face
		-1.0, -1.0, 1.0, 1.0, -1.0, 1.0, 1.0, 1.0, 1.0, -1.0, 1.0, 1.0,
		// Back face
		-1.0, -1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, 1.0, -1.0, -1.0,
		// Top face
		-1.0, 1.0, -1.0, -1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, -1.0,
		// Bottom face
		-1.0, -1.0, -1.0, 1.0, -1.0, -1.0, 1.0, -1.0, 1.0, -1.0, -1.0, 1.0,
		// Right face
		1.0, -1.0, -1.0, 1.0, 1.0, -1.0, 1.0, 1.0, 1.0, 1.0, -1.0, 1.0,
		// Left face
		-1.0, -1.0, -1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, 1.0, -1.0,
	];

	const normals = [
		// Front
		0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0,
		// Back
		0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0,
		// Top
		0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0,
		//// Bottom
		0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0,
		//// Right
		1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0,
		//// Left
		-1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0, -1.0, 0.0, 0.0,
	];

	const indices = [
		0,  1,  2,  0,  2,  3,    // front
		4,  5,  6,  4,  6,  7,    // back
		8,  9,  10, 8,  10, 11,   // top
		12, 13, 14, 12, 14, 15,   // bottom
		16, 17, 18, 16, 18, 19,   // right
		20, 21, 22, 20, 22, 23,   // left
	];

	// Initialize
	const canvas = document.querySelector("canvas");
	const bodyWidth = document.querySelector("body").clientWidth;
	//canvas.clientWidth = bodyWidth;
	canvas.clientHeight = canvas.clientWidth;
	canvas.width = canvas.clientWidth;
	canvas.height = canvas.clientWidth;

	// Setup event handlers
	canvas.addEventListener("mousedown", () => { dragActive = true; });
	document.addEventListener("mouseup", () => { dragActive = false; });
	document.addEventListener("mousemove", (event) => { 
		if(dragActive) {
			voxelOrientation.x += event.movementX * 0.005;
			voxelOrientation.y += event.movementY * 0.005;
		}
	});

	// Setup modal menus
	modalInfos = [];
	modalMenus.forEach((element, i) => {
		modalInfos[i] = {
			toggler: document.querySelector("#" + element + "-toggler"),
			menu: document.querySelector("#" + element + "-menu"),
		};
	});

	modalInfos.forEach((info) => {
		info.toggler.addEventListener("click", () => {
			if(info.toggler.classList.contains("selected")) {
				info.toggler.classList.remove("selected");
				info.menu.classList.remove("visible");
			} else {
				modalInfos.forEach((other) => {
					other.toggler.classList.remove("selected");
					other.menu.classList.remove("visible");
				});
				info.toggler.classList.add("selected");
				info.menu.classList.add("visible");
			}
		});
	});

	// Setup WebGL
	const gl = canvas.getContext("webgl2");
	if(gl === null) {
		alert("Unable to initialize WebGL. Your browser or machine may not support it.");
		return;
	}

	const vertShader = loadShader(gl, gl.VERTEX_SHADER, vertSrc);
	const fragShader = loadShader(gl, gl.FRAGMENT_SHADER, fragSrc);

	const program = gl.createProgram();
	gl.attachShader(program, vertShader);
	gl.attachShader(program, fragShader);
	gl.linkProgram(program);
	if(!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		alert(`Unable to initialize the shader program: ${gl.getProgramInfoLog(program)}`);
		return null;
	}

	const programInfo = {
		program: program,
		attributeLocations: {
			vertexPosition: gl.getAttribLocation(program, "aPos"),
			vertexNormal: gl.getAttribLocation(program, "aNormal"),
		},
		uniformLocations: {
			projectionMatrix: gl.getUniformLocation(program, "uProjection"),
			modelViewMatrix: gl.getUniformLocation(program, "uModelView"),
			normalMatrix: gl.getUniformLocation(program, "uNormal"),
			instanceToVoxelMap: gl.getUniformLocation(program, "uInstanceToVoxel"),
		},
	};

	const vertBuffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, vertBuffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

	const indexBuffer = gl.createBuffer();
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

	const normalBuffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);

	gridLength = 16;
	let instanceToVoxelMap = [gridLength * gridLength * gridLength];

	instanceToVoxelBuffer = gl.createBuffer();
	gl.bindBuffer(gl.UNIFORM_BUFFER, instanceToVoxelBuffer);
	gl.bufferData(gl.UNIFORM_BUFFER, new Float32Array(instanceToVoxelMap), gl.DYNAMIC_DRAW);

	let then = 0.0;
	function render(now) {
		if(dragActive) {
			document.querySelector("html").style.cursor = "grab"; 
		} else {
			document.querySelector("html").style.cursor = "auto"; 
		}
		
		deltaTime = now - then;
		then = now;
	
		gl.clearColor(0.0, 0.0, 0.0, 1.0);
		gl.clearDepth(1.0);

		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);

		gl.enable(gl.BLEND);
		gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl._ONE, gl.ZERO);

		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

		const fov = (45.0 * Math.PI) / 180.0;
		const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
		const zNear = 0.1;
		const zFar = 250.0;
		const projectionMatrix = mat4.create();
		mat4.perspective(projectionMatrix, fov, aspect, zNear, zFar);

		const modelViewMatrix = mat4.create();
		mat4.translate(modelViewMatrix, modelViewMatrix, [-0.0, 0.0, -110.0]);
		//mat4.rotate(modelViewMatrix, modelViewMatrix, voxelOrientation.z, [1.0, 0.0, 0.0]);
		mat4.rotate(modelViewMatrix, modelViewMatrix, voxelOrientation.y, [1.0, 0.0, 0.0]);
		mat4.rotate(modelViewMatrix, modelViewMatrix, voxelOrientation.x, [0.0, 1.0, 0.0]);

		const normalMatrix = mat4.create();
		mat4.invert(normalMatrix, modelViewMatrix);
		mat4.transpose(normalMatrix, normalMatrix);

		gl.bindBuffer(gl.ARRAY_BUFFER, vertBuffer);
		// args: location, num components, type, normalize, stride, offset
		gl.vertexAttribPointer(programInfo.attributeLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo.attributeLocations.vertexPosition);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

		gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
		// args: location, num components, type, normalize, stride, offset
		gl.vertexAttribPointer(programInfo.attributeLocations.vertexNormal, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo.attributeLocations.vertexNormal);

		gl.useProgram(programInfo.program);

		gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
		gl.uniformMatrix4fv(programInfo.uniformLocations.modelViewMatrix, false, modelViewMatrix);
		gl.uniformMatrix4fv(programInfo.uniformLocations.normalMatrix, false, normalMatrix);

		gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, 4096);

		requestAnimationFrame(render);
	}
	requestAnimationFrame(render);
}

function loadShader(gl, type, source) {
	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);

	if(!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		alert(`An error occured compiling shaders: ${gl.getShaderInfoLog(shader)}`);
		gl.deleteShader(shader);
		return null;
	}
	return shader;
}

function sort_voxels(instanceToVoxelMap, gridLength, camPosition)
{
	xPositiveTerm = 0;
	xNegativeTerm = 0;
	xUnitTerm = 0;
	xRowTerm = 0;
	xSliceTerm = 0;

	yPositiveTerm = 0;
	yNegativeTerm = 0;
	yUnitTerm = 0;
	yRowTerm = 0;
	ySliceTerm = 0;

	zPositiveTerm = 0;
	zNegativeTerm = 0;
	zUnitTerm = 0;
	zRowTerm = 0;
	zSliceTerm = 0;

	xAbs = fabs(camPosition.x[0]);
	yAbs = fabs(camPosition.x[1]);
	zAbs = fabs(camPosition.x[2]);

	if(zAbs > yAbs) {
		if(zAbs > xAbs) {
			zSliceTerm = 1;
			if(xAbs > yAbs) {
				xRowTerm = 1;
				yUnitTerm = 1;
			}
			else {
				yRowTerm = 1;
				xUnitTerm = 1;
			}
		}
		else {
			xSliceTerm = 1;
			zRowTerm = 1;
			yUnitTerm = 1;
		}
	}
	// yAbs > zAbs 
	else {
		if(yAbs > xAbs) {
			ySliceTerm = 1;
			if(zAbs > xAbs) {
				zRowTerm = 1;
				xUnitTerm = 1;
			}
			else {
				xRowTerm = 1;
				zUnitTerm = 1;
			}
		}
		else {
			xSliceTerm = 1;
			yRowTerm = 1;
			zUnitTerm = 1;
		}
	}

	if(camPosition.x >= 0) {
		xPositiveTerm = 1;
	}
	else {
		xNegativeTerm = 1;
	}

	if(camPosition.y >= 0) {
		yPositiveTerm = 1;
	}
	else {
		yNegativeTerm = 1;
	}

	if(camPosition.z >= 0) {
		zPositiveTerm = 1;
	}
	else {
		zNegativeTerm = 1;
	}

	gridArea = gridLength * gridLength;
	for(i = 0; i < gridVolume; i++) {
		unitIndex = i % gridLength;
		rowIndex = (i % gridArea) / gridLength;
		sliceIndex = i / gridArea;

		x =
			  (unitIndex  * xPositiveTerm + (gridLength - 1 - unitIndex)  * xNegativeTerm) * xUnitTerm
			+ (rowIndex   * xPositiveTerm + (gridLength - 1 - row_index)   * xNegativeTerm) * xRowTerm
			+ (sliceIndex * xPositiveTerm + (gridLength - 1 - sliceIndex) * xNegativeTerm) * xSliceTerm;
		y =
			  (unitIndex  * yPositiveTerm + (gridLength - 1 - unitIndex)  * yNegativeTerm) * yUnitTerm
			+ (rowIndex   * yPositiveTerm + (gridLength - 1 - rowIndex)   * yNegativeTerm) * yRowTerm
			+ (sliceIndex * yPositiveTerm + (gridLength - 1 - sliceIndex) * yNegativeTerm) * ySliceTerm;
		z =
			  (unitIndex  * zPositiveTerm + (gridLength - 1 - unitIndex)  * zNegativeTerm) * zUnitTerm
			+ (rowIndex   * zPositiveTerm + (gridLength - 1 - rowIndex)   * zNegativeTerm) * zRowTerm
			+ (sliceIndex * zPositiveTerm + (gridLength - 1 - sliceIndex) * zNegativeTerm) * zSliceTerm;

		instance_to_voxel_map[i] = z * gridArea + y * gridLength + x;
	}
}
