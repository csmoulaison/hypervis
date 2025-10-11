let deltaTime = 0.0;

let visualizer = {
	orientation: { x: 0.0, y: 0.0 },
	dragActive: false,
	columns: [],
	table: [],

	gridLength: 24,
	gridValues: [],
};

let gl = null;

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

		uniform mat4 uModelView;
		uniform mat4 uProjection;
		uniform float uValue;

		out mediump float red;

		void main() {
			// Position
			gl_Position = uProjection * uModelView * aPos;
			red = uValue;
		}
	`;

	const fragSrc = `#version 300 es
		in mediump float red;
		out mediump vec4 fragColor;
		void main() {
			mediump vec3 color = vec3(red, 0.1 + red * 0.1, 0.4 - red * 0.2);
			fragColor = vec4(color, 0.1 + red * 0.2);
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
	canvas.addEventListener("mousedown", () => { visualizer.dragActive = true; });
	document.addEventListener("mouseup", () => { visualizer.dragActive = false; });
	document.addEventListener("mousemove", (event) => { 
		if(visualizer.dragActive) {
			visualizer.orientation.x += event.movementX * 0.005;
			visualizer.orientation.y += event.movementY * 0.005;
		}
	});

	// Setup load data handler
	const fileInput = document.querySelector("#load-data");
	fileInput.addEventListener("change", async () => {
		const [file] = fileInput.files;
		if(file) {
			const text = await file.text();
			const lines = text.split('\n');

			visualizer.columns = lines[0].split(',');
			for(i = 1; i < lines.length - 1; i++) {
				visualizer.table[i] = lines[i].split(',');
			}

			let styleStr = "";
			visualizer.columns.forEach(() => {
				styleStr += " 1fr"
			});

			let recordsStr = "";

			recordsStr += `<div class='record table-record' style='grid-template-columns:${styleStr}'>`;
			visualizer.columns.forEach((column) => {
				recordsStr += `<div>${column}</div>`
			});
			recordsStr += "</div>";

			visualizer.table.forEach((record) => {
				recordsStr += `<div class='record table-record' style='grid-template-columns:${styleStr}'>`;
				record.forEach((value) => {
					recordsStr += `<div>${value}</div>`
				});
				recordsStr += "</div>";
			});
			document.querySelector("#table-menu .table").innerHTML = recordsStr;

			recalculate_visualizer();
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
	gl = canvas.getContext("webgl2");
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
			value: gl.getUniformLocation(program, "uValue"),
			//instanceToVoxelMap: gl.getUniformLocation(program, "uInstanceToVoxel"),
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

	/*let instanceToVoxelMap = [gridLength * gridLength * gridLength];
	instanceToVoxelBuffer = gl.createBuffer();
	gl.bindBuffer(gl.UNIFORM_BUFFER, instanceToVoxelBuffer);
	gl.bufferData(gl.UNIFORM_BUFFER, new Float32Array(instanceToVoxelMap), gl.DYNAMIC_DRAW);*/

	recalculate_visualizer();
	let then = 0.0;
	function render(now) {
		if(visualizer.dragActive) {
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

		//mat4.rotate(modelViewMatrix, modelViewMatrix, visualizer.orientation.z, [1.0, 0.0, 0.0]);

		gl.bindBuffer(gl.ARRAY_BUFFER, vertBuffer);
		// args: location, num components, type, normalize, stride, offset
		gl.vertexAttribPointer(programInfo.attributeLocations.vertexPosition, 3, gl.FLOAT, false, 0, 0);
		gl.enableVertexAttribArray(programInfo.attributeLocations.vertexPosition);

		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

		gl.useProgram(programInfo.program);

		const length = visualizer.gridLength;
		const volume = length * length * length;
		const scale = 3.0;
		for(i = 0; i < volume; i++) {
			const modelViewMatrix = mat4.create();
			mat4.translate(modelViewMatrix, modelViewMatrix, [-0.0, 0.0, -140.0]);

			const offset = [0.0, 0.0, 0.0];
			offset[0] = i % length;
			offset[1] = Math.floor(i / length) % length;
			offset[2] = Math.floor(Math.floor(i / length) / length);
			offset.forEach((comp, j) => {
				offset[j] *= scale;
				offset[j] += ((-length * scale) / 2.0) + 1.0;
			});

			mat4.rotate(modelViewMatrix, modelViewMatrix, visualizer.orientation.y, [1.0, 0.0, 0.0]);
			mat4.rotate(modelViewMatrix, modelViewMatrix, visualizer.orientation.x, [0.0, 1.0, 0.0]);
			mat4.translate(modelViewMatrix, modelViewMatrix, offset);

			const normalMatrix = mat4.create();
			mat4.invert(normalMatrix, modelViewMatrix);
			mat4.transpose(normalMatrix, normalMatrix);

			gl.uniformMatrix4fv(programInfo.uniformLocations.modelViewMatrix, false, modelViewMatrix);
			gl.uniformMatrix4fv(programInfo.uniformLocations.projectionMatrix, false, projectionMatrix);
			gl.uniformMatrix4fv(programInfo.uniformLocations.normalMatrix, false, normalMatrix);
			gl.uniform1f(programInfo.uniformLocations.value, visualizer.gridValues[i]);

			gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
		}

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

function recalculate_visualizer() {
	const length = visualizer.gridLength;
	const volume = length * length * length

	// Get min and max value for each dimension.
	let ranges = [];
	visualizer.columns.forEach((col, i) => {
		ranges[i] = { min: Infinity, max: -Infinity };
	});
	visualizer.table.forEach((record) => {
		record.forEach((val, j) => {
			let valnum = Number(val);
			if(j == 1) {
				valnum = Math.min(valnum, 200);
			}
			if(ranges[j].min > valnum) {
				ranges[j].min = valnum;
			}
			if(ranges[j].max < valnum) {
				ranges[j].max = valnum;
			}
		});
	});

	// Populate sets
	let xSets = [];
	let ySets = [];
	let zSets = [];
	for(i = 0; i < visualizer.gridLength; i++) {
		xSets[i] = new Set();
		ySets[i] = new Set();
		zSets[i] = new Set();
	}
	visualizer.table.forEach((record, i) => {
		const xi = Math.floor(((Number(record[3]) - ranges[3].min) / ranges[3].max) * (visualizer.gridLength - 1));
		const yi = Math.floor(((Number(record[1]) - ranges[1].min) / ranges[1].max) * (visualizer.gridLength - 1));
		const zi = Math.floor(((Number(record[2]) - ranges[2].min) / ranges[2].max) * (visualizer.gridLength - 1));

		if(xi < visualizer.gridLength) {
			xSets[xi].add(i);
		}
		if(yi < visualizer.gridLength) {
			ySets[yi].add(i);
		}
		if(zi < visualizer.gridLength) {
			zSets[zi].add(i);
		}
	});

	let hitsMax = 0;
	for(i = 0; i < visualizer.gridLength; i++) {
		xSize = xSets[i].size;
		ySize = ySets[i].size;
		zSize = zSets[i].size;
		if(xSize > hitsMax) {
			hitsMax = xSize;
		}
		if(ySize > hitsMax) {
			hitsMax = ySize;
		}
		if(zSize > hitsMax) {
			hitsMax = zSize;
		}
	}

	for(i = 0; i < volume; i++) {
		const x = Math.floor(i % length);
		const y = Math.floor((i / length) % length);
		const z = Math.floor((i / length) / length);

		visualizer.gridValues[i] = xSets[x].intersection(ySets[y].intersection(zSets[z])).size - 0.4;
	};
}
